// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
  getCatalogRolloutMetrics: vi.fn(),
  flags: {
    catalog_dump_import: false,
    catalog_v2_search: true,
    catalog_layout_switcher: true,
    catalog_demand_hydration: true,
  },
}));

vi.mock("@/lib/env", () => ({
  env: { HEALTHCHECK_SECRET: "health-test-secret" },
}));
vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: mocks.createAdminClient,
}));
vi.mock("@/modules/catalog/rollout-observability.server", () => ({
  getCatalogRolloutMetrics: mocks.getCatalogRolloutMetrics,
}));
vi.mock("@/modules/catalog/rollout.server", () => ({
  getCatalogFeatureFlags: () => mocks.flags,
}));

import { GET } from "./route";

function request(authorization?: string) {
  return new NextRequest("https://example.com/api/health?deep=1", {
    headers: authorization ? { authorization } : {},
  });
}

describe("catalog deep health", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.flags.catalog_v2_search = true;
    mocks.createAdminClient.mockReturnValue({
      from: vi.fn().mockReturnValue({
        select: vi.fn().mockResolvedValue({ data: null, error: null }),
      }),
    });
    mocks.getCatalogRolloutMetrics.mockResolvedValue({
      snapshot: {
        status: "active",
        id: "70000000-0000-4000-8000-000000000001",
        sourceFetchedAt: "2026-08-10T00:00:00.000Z",
        ageSeconds: 60,
        rows: 179_619,
      },
      queue: {
        depth: 2,
        oldestAgeSeconds: 30,
        pending: 1,
        running: 1,
        retryable: 0,
        failed: 0,
        maxAttempts: 1,
      },
    });
  });

  it("keeps catalog metrics behind the protected deep-health secret", async () => {
    const response = await GET(request());

    expect(response.status).toBe(401);
    expect(mocks.createAdminClient).not.toHaveBeenCalled();
  });

  it("returns aggregate snapshot, queue, flag, and database health", async () => {
    const response = await GET(request("Bearer health-test-secret"));

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      status: "ok",
      dependencies: {
        database: { status: "ok" },
        catalog: {
          status: "ok",
          flags: { catalog_v2_search: true },
          metrics: {
            snapshot: { status: "active", rows: 179_619 },
            queue: { depth: 2 },
          },
        },
      },
    });
  });

  it("fails closed when v2 search is on but no active snapshot exists", async () => {
    mocks.getCatalogRolloutMetrics.mockResolvedValue({
      snapshot: {
        status: "missing",
        id: null,
        sourceFetchedAt: null,
        ageSeconds: null,
        rows: null,
      },
      queue: {
        depth: 0,
        oldestAgeSeconds: null,
        pending: 0,
        running: 0,
        retryable: 0,
        failed: 0,
        maxAttempts: 0,
      },
    });

    const response = await GET(request("Bearer health-test-secret"));

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      status: "degraded",
      dependencies: { catalog: { status: "error" } },
    });
  });
});
