// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  getUser: vi.fn(),
  applyTo: vi.fn((response: Response) => response),
}));

vi.mock("@/lib/supabase/server", () => ({
  createRouteClient: () => ({
    client: { auth: { getUser: mocks.getUser } },
    applyTo: mocks.applyTo,
  }),
}));

import { GET } from "./route";

describe("GET /api/auth/confirmation-status", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("detects a session created by an email callback in another tab", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });

    const response = await GET(
      new NextRequest(
        "https://boardgame-taste.vercel.app/api/auth/confirmation-status",
      ),
    );

    expect(await response.json()).toEqual({ confirmed: true });
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(mocks.applyTo).toHaveBeenCalledOnce();
  });

  it("keeps waiting while no confirmed session exists", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: null },
      error: { code: "session_not_found" },
    });

    const response = await GET(
      new NextRequest(
        "https://boardgame-taste.vercel.app/api/auth/confirmation-status",
      ),
    );

    expect(await response.json()).toEqual({ confirmed: false });
  });
});
