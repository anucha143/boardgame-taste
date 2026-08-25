// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  createAdminClient: vi.fn(),
  getAuthenticatedUser: vi.fn(),
  prepare: vi.fn(),
  loggerWarn: vi.fn(),
}));

vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: mocks.createAdminClient,
}));
vi.mock("@/lib/supabase/auth.server", () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));
vi.mock("@/modules/account/repository.server", () => ({
  prepareAccountPreferenceTaxonomies: mocks.prepare,
}));
vi.mock("@/lib/logger", () => ({
  logger: { warn: mocks.loggerWarn },
}));

import { POST } from "./route";

function request(origin = "https://boardgametaste.example") {
  return new NextRequest(
    "https://boardgametaste.example/api/catalog/preferences",
    {
      method: "POST",
      headers: { origin, "content-type": "application/json" },
      body: JSON.stringify({
        favoriteMechanics: ["Tile Placement"],
        favoriteCategories: ["Puzzle"],
      }),
    },
  );
}

describe("POST /api/catalog/preferences", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAuthenticatedUser.mockResolvedValue({
      user: { id: "11111111-1111-4111-8111-111111111111" },
    });
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.createAdminClient.mockReturnValue({});
    mocks.prepare.mockResolvedValue(undefined);
  });

  it("prepares selected taxonomy metadata before a direct RLS save", async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(mocks.prepare).toHaveBeenCalledWith(
      {},
      {
        favoriteMechanics: ["Tile Placement"],
        favoriteCategories: ["Puzzle"],
      },
    );
    expect(response.headers.get("cache-control")).toContain("no-store");
  });

  it("fails closed without a fresh authenticated session", async () => {
    mocks.getAuthenticatedUser.mockResolvedValue(null);

    const response = await POST(request());

    expect(response.status).toBe(401);
    expect(mocks.prepare).not.toHaveBeenCalled();
  });

  it("rejects cross-origin preparation requests", async () => {
    const response = await POST(request("https://attacker.example"));

    expect(response.status).toBe(403);
    expect(mocks.getAuthenticatedUser).not.toHaveBeenCalled();
  });
});
