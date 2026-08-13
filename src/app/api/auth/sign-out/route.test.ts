// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  isSameOriginMutation: vi.fn(),
  signOut: vi.fn(),
  applyTo: vi.fn((response: Response) => response),
}));

vi.mock("@/lib/request-security", () => ({
  isSameOriginMutation: mocks.isSameOriginMutation,
}));
vi.mock("@/lib/supabase/server", () => ({
  createRouteClient: () => ({
    client: { auth: { signOut: mocks.signOut } },
    applyTo: mocks.applyTo,
  }),
}));

import { POST } from "./route";

function request() {
  return new NextRequest(
    "https://boardgame-taste.vercel.app/api/auth/sign-out",
    {
      method: "POST",
      headers: { origin: "https://boardgame-taste.vercel.app" },
    },
  );
}

describe("POST /api/auth/sign-out", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.isSameOriginMutation.mockReturnValue(true);
    mocks.signOut.mockResolvedValue({ error: null });
  });

  it("copies cleared Supabase session cookies to the response", async () => {
    const response = await POST(request());

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual({ ok: true });
    expect(mocks.applyTo).toHaveBeenCalledOnce();
  });

  it("does not report success when Supabase cannot clear the session", async () => {
    mocks.signOut.mockResolvedValue({ error: { message: "unavailable" } });

    const response = await POST(request());

    expect(response.status).toBe(503);
    expect(await response.json()).toEqual({ ok: false });
  });
});
