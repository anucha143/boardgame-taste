// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { BggInvalidResponseError, BggRateLimitedError } from "./errors";
import {
  calculateHydrationRetryAt,
  CATALOG_HYDRATION_BATCH_SIZE,
  enqueueCatalogDetailHydration,
  fulfillCatalogHydrationDemand,
  processCatalogHydrationQueue,
} from "./hydration-queue.server";

function job(overrides: Record<string, unknown> = {}) {
  return {
    id: crypto.randomUUID(),
    job_type: "game_detail",
    external_key: "230802",
    game_id: null,
    status: "running",
    attempts: 1,
    max_attempts: 5,
    next_run_at: "2026-08-10T00:00:00.000Z",
    locked_at: "2026-08-10T00:00:00.000Z",
    locked_by: "test-worker",
    last_error_code: null,
    priority: 40,
    request_source: "discover_first_page",
    last_requested_at: "2026-08-10T00:00:00.000Z",
    created_at: "2026-08-10T00:00:00.000Z",
    updated_at: "2026-08-10T00:00:00.000Z",
    ...overrides,
  };
}

function adminWithJobs(jobs: ReturnType<typeof job>[]) {
  const updates: Array<Record<string, unknown>> = [];
  const admin = {
    rpc: vi.fn().mockImplementation((name: string) => {
      if (
        name === "claim_bgg_sync_jobs" ||
        name === "claim_bgg_detail_hydration_jobs"
      ) {
        return Promise.resolve({ data: jobs, error: null });
      }
      return Promise.resolve({ data: 1, error: null });
    }),
    from: vi.fn().mockReturnValue({
      update: vi.fn().mockImplementation((payload) => ({
        eq: vi.fn().mockReturnValue({
          eq: vi.fn().mockImplementation(async () => {
            updates.push(payload);
            return { data: null, error: null };
          }),
        }),
      })),
    }),
  };
  return { admin, updates };
}

describe("catalog hydration queue", () => {
  it("deduplicates and bounds enqueue batches before calling the database", async () => {
    const { admin } = adminWithJobs([]);
    const ids = Array.from(
      { length: CATALOG_HYDRATION_BATCH_SIZE + 5 },
      (_, index) => index + 1,
    );

    await enqueueCatalogDetailHydration(
      admin as never,
      [1, 1, ...ids],
      "discover_first_page",
    );

    expect(admin.rpc).toHaveBeenCalledWith("enqueue_bgg_detail_hydration", {
      p_bgg_ids: ids.slice(0, CATALOG_HYDRATION_BATCH_SIZE),
      p_priority: 40,
      p_source: "discover_first_page",
    });
  });

  it("uses the detail-only claim path for request-driven workers", async () => {
    const { admin } = adminWithJobs([]);

    await fulfillCatalogHydrationDemand({
      admin: admin as never,
      service: {} as never,
      bggIds: [230802],
      source: "detail_open",
    });

    expect(admin.rpc).toHaveBeenCalledWith("claim_bgg_detail_hydration_jobs", {
      p_worker_id: expect.stringMatching(/^demand-/),
      p_limit: 12,
    });
    expect(admin.rpc).not.toHaveBeenCalledWith(
      "claim_bgg_sync_jobs",
      expect.anything(),
    );
  });

  it("hydrates claimed game details in one bounded batch", async () => {
    const jobs = [
      job(),
      job({ id: crypto.randomUUID(), external_key: "266192" }),
    ];
    const { admin, updates } = adminWithJobs(jobs);
    const service = {
      hydrateGames: vi.fn().mockResolvedValue({
        games: [{ bggId: 230802 }, { bggId: 266192 }],
        freshIds: new Set(),
        refreshedIds: new Set([230802, 266192]),
        staleFallbackIds: new Set(),
        missingIds: new Set(),
      }),
    };

    await expect(
      processCatalogHydrationQueue({
        admin: admin as never,
        service: service as never,
        workerId: "test-worker",
      }),
    ).resolves.toMatchObject({ claimed: 2, succeeded: 2, failed: 0 });
    expect(service.hydrateGames).toHaveBeenCalledTimes(1);
    expect(service.hydrateGames).toHaveBeenCalledWith([
      { bggId: 230802 },
      { bggId: 266192 },
    ]);
    expect(updates).toEqual([
      expect.objectContaining({ status: "succeeded" }),
      expect.objectContaining({ status: "succeeded" }),
    ]);
  });

  it("isolates an invalid sparse game without failing valid games in its batch", async () => {
    const jobs = [
      job({ external_key: "239637" }),
      job({ id: crypto.randomUUID(), external_key: "242302" }),
      job({ id: crypto.randomUUID(), external_key: "38453" }),
    ];
    const { admin, updates } = adminWithJobs(jobs);
    const service = {
      hydrateGames: vi.fn().mockImplementation(async (requests) => {
        const ids = requests.map(({ bggId }: { bggId: number }) => bggId);
        if (ids.includes(239637)) {
          return {
            games: [],
            freshIds: new Set<number>(),
            refreshedIds: new Set<number>(),
            staleFallbackIds: new Set<number>(),
            missingIds: new Set(ids),
            loadError: new BggInvalidResponseError(),
          };
        }
        return {
          games: ids.map((bggId: number) => ({ bggId })),
          freshIds: new Set<number>(),
          refreshedIds: new Set(ids),
          staleFallbackIds: new Set<number>(),
          missingIds: new Set<number>(),
        };
      }),
    };

    await expect(
      processCatalogHydrationQueue({
        admin: admin as never,
        service: service as never,
        workerId: "test-worker",
      }),
    ).resolves.toMatchObject({ claimed: 3, succeeded: 2, failed: 1 });
    expect(service.hydrateGames).toHaveBeenCalledTimes(5);
    expect(
      updates.filter((update) => update.status === "succeeded"),
    ).toHaveLength(2);
    expect(updates.filter((update) => update.status === "failed")).toHaveLength(
      1,
    );
  });

  it("keeps retryable upstream telemetry and schedules jittered backoff", async () => {
    const { admin, updates } = adminWithJobs([job({ attempts: 2 })]);
    const now = new Date("2026-08-10T00:00:00.000Z");
    const service = {
      hydrateGames: vi.fn().mockResolvedValue({
        games: [{ bggId: 230802 }],
        freshIds: new Set(),
        refreshedIds: new Set(),
        staleFallbackIds: new Set([230802]),
        missingIds: new Set(),
        loadError: new BggRateLimitedError(),
      }),
    };

    await expect(
      processCatalogHydrationQueue({
        admin: admin as never,
        service: service as never,
        workerId: "test-worker",
        now: () => now,
        random: () => 0.5,
      }),
    ).resolves.toMatchObject({ retryable: 1, failed: 0 });
    expect(updates[0]).toMatchObject({
      status: "retryable",
      last_error_code: "BGG_RATE_LIMITED",
      next_run_at: "2026-08-10T00:02:00.000Z",
    });
  });

  it("caps exponential backoff at 60 minutes with bounded jitter", () => {
    const now = new Date("2026-08-10T00:00:00.000Z");
    expect(calculateHydrationRetryAt(now, 10, 1).toISOString()).toBe(
      "2026-08-10T01:00:00.000Z",
    );
  });
});
