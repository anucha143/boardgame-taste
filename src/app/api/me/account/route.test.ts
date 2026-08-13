// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  rpc: vi.fn(),
  signOut: vi.fn(),
  purge: vi.fn(),
  loggerError: vi.fn(),
  loggerWarn: vi.fn(),
}));

vi.mock("@/lib/supabase/auth.server", () => ({
  getAuthenticatedUser: () =>
    Promise.resolve({
      user: { id: "user-1" },
      supabase: { rpc: mocks.rpc, auth: { signOut: mocks.signOut } },
    }),
}));

vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: () => ({ admin: true }),
}));

vi.mock("@/modules/account/deletion.server", () => ({
  purgeAccountIdentity: mocks.purge,
}));

vi.mock("@/lib/logger", () => ({
  logger: { error: mocks.loggerError, warn: mocks.loggerWarn },
}));

import { DELETE } from "./route";

function request() {
  return new NextRequest("https://boardgame-taste.vercel.app/api/me/account", {
    method: "DELETE",
    headers: { origin: "https://boardgame-taste.vercel.app" },
  });
}

describe("DELETE /api/me/account", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.rpc.mockResolvedValue({
      data: { requested_at: "2026-08-14T00:00:00Z" },
      error: null,
    });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.purge.mockResolvedValue({ ok: true });
  });

  it("purges the auth identity immediately", async () => {
    const response = await DELETE(request());

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      status: "completed",
    });
    expect(mocks.purge).toHaveBeenCalledWith({ admin: true }, "user-1");
  });

  it("keeps the deletion request queued if the immediate purge fails", async () => {
    mocks.purge.mockResolvedValue({ ok: false, code: "TEMPORARY" });

    const response = await DELETE(request());

    expect(response.status).toBe(202);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      status: "pending",
    });
  });
});
