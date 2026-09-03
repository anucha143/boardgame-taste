// @vitest-environment node

import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getAuthenticatedUser: vi.fn(),
  rpc: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/lib/supabase/auth.server", () => ({
  getAuthenticatedUser: mocks.getAuthenticatedUser,
}));

vi.mock("@/lib/logger", () => ({
  logger: { error: vi.fn(), warn: vi.fn() },
}));

import { GET, POST } from "./route";

function authenticated() {
  return {
    user: { id: "11111111-1111-4111-8111-111111111111" },
    supabase: {
      rpc: mocks.rpc,
      auth: { signOut: mocks.signOut },
    },
  };
}

describe("/api/me/account recovery", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.getAuthenticatedUser.mockResolvedValue(authenticated());
  });

  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("returns only the signed-in account workflow status", async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        accountStatus: "deleting",
        onboardingCompletedAt: "2026-08-01T00:00:00Z",
        deletion: {
          requestId: "22222222-2222-4222-8222-222222222222",
          status: "requested",
          purgeAfter: "2026-10-01T00:00:00Z",
        },
      },
      error: null,
    });

    const response = await GET();

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.rpc).toHaveBeenCalledWith("get_own_account_status");
    await expect(response.json()).resolves.toMatchObject({
      accountStatus: "deleting",
      deletion: { status: "requested" },
    });
  });

  it("rejects an originless recovery mutation before authentication", async () => {
    vi.stubEnv("NODE_ENV", "production");
    const response = await POST(
      new NextRequest("https://boardgametaste.example/api/me/account", {
        method: "POST",
      }),
    );

    expect(response.status).toBe(403);
    expect(mocks.getAuthenticatedUser).not.toHaveBeenCalled();
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("restores a recoverable account through the audited RPC", async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        restored: true,
        accountStatus: "active",
        onboardingCompletedAt: "2026-08-01T00:00:00Z",
      },
      error: null,
    });

    const response = await POST(
      new NextRequest("https://boardgametaste.example/api/me/account", {
        method: "POST",
        headers: { origin: "https://boardgametaste.example" },
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.rpc).toHaveBeenCalledWith("cancel_account_deletion");
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      recovery: { restored: true, accountStatus: "active" },
    });
  });

  it("reports a closed recovery window without reactivating the account", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "55000" },
    });

    const response = await POST(
      new NextRequest("https://boardgametaste.example/api/me/account", {
        method: "POST",
        headers: { origin: "https://boardgametaste.example" },
      }),
    );

    expect(response.status).toBe(409);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "DELETE_CANCELLATION_CLOSED" },
    });
  });
});
