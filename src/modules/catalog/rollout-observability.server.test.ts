// @vitest-environment node

import { describe, expect, it, vi } from "vitest";

import { getCatalogRolloutMetrics } from "./rollout-observability.server";

describe("catalog rollout observability", () => {
  it("maps the service-role RPC to a privacy-safe aggregate contract", async () => {
    const admin = {
      rpc: vi.fn().mockResolvedValue({
        data: [
          {
            snapshot_status: "active",
            active_snapshot_id: "70000000-0000-4000-8000-000000000001",
            snapshot_source_fetched_at: "2026-08-10T00:00:00.000Z",
            snapshot_age_seconds: 120,
            snapshot_rows: 179_619,
            queue_depth: 4,
            queue_oldest_age_seconds: 90,
            queue_pending: 2,
            queue_running: 1,
            queue_retryable: 1,
            queue_failed: 3,
            queue_max_attempts: 2,
          },
        ],
        error: null,
      }),
    };

    await expect(getCatalogRolloutMetrics(admin as never)).resolves.toEqual({
      snapshot: {
        status: "active",
        id: "70000000-0000-4000-8000-000000000001",
        sourceFetchedAt: "2026-08-10T00:00:00.000Z",
        ageSeconds: 120,
        rows: 179_619,
      },
      queue: {
        depth: 4,
        oldestAgeSeconds: 90,
        pending: 2,
        running: 1,
        retryable: 1,
        failed: 3,
        maxAttempts: 2,
      },
    });
  });

  it("fails with only the database error code", async () => {
    const admin = {
      rpc: vi.fn().mockResolvedValue({
        data: null,
        error: { code: "42501", message: "private database detail" },
      }),
    };

    await expect(getCatalogRolloutMetrics(admin as never)).rejects.toThrow(
      "42501",
    );
    await expect(getCatalogRolloutMetrics(admin as never)).rejects.not.toThrow(
      "private database detail",
    );
  });
});
