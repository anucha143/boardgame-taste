// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  isSameOriginMutation: vi.fn(),
  isCatalogFeatureEnabled: vi.fn(),
}));

vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/lib/request-security", () => ({
  isSameOriginMutation: mocks.isSameOriginMutation,
}));
vi.mock("@/modules/catalog/rollout.server", () => ({
  isCatalogFeatureEnabled: mocks.isCatalogFeatureEnabled,
}));

import { POST } from "./route";

describe("POST /api/catalog/hydration rollout", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isSameOriginMutation.mockReturnValue(true);
    mocks.isCatalogFeatureEnabled.mockReturnValue(false);
  });

  it("fails closed before rate limiting or queue work when hydration is off", async () => {
    const response = await POST(
      new NextRequest("https://example.com/api/catalog/hydration", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          origin: "https://example.com",
        },
        body: JSON.stringify({ bggId: 230802, source: "library" }),
      }),
    );

    expect(response.status).toBe(404);
    expect(await response.json()).toMatchObject({
      error: { code: "CATALOG_HYDRATION_DISABLED" },
    });
    expect(mocks.consumeRateLimit).not.toHaveBeenCalled();
  });
});
