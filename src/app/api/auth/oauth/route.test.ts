// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  isSameOriginMutation: vi.fn(),
  signInWithOAuth: vi.fn(),
  fetch: vi.fn(),
  applyTo: vi.fn((response: Response) => response),
}));

vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/lib/request-security", () => ({
  isSameOriginMutation: mocks.isSameOriginMutation,
}));
vi.mock("@/lib/supabase/server", () => ({
  isServerSupabaseConfigured: () => true,
  createRouteClient: () => ({
    client: {
      auth: { signInWithOAuth: mocks.signInWithOAuth },
    },
    applyTo: mocks.applyTo,
  }),
}));

import { POST } from "./route";

vi.stubGlobal("fetch", mocks.fetch);

function request(body: unknown) {
  return new NextRequest("https://boardgame-taste.vercel.app/api/auth/oauth", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      origin: "https://boardgame-taste.vercel.app",
    },
    body: JSON.stringify(body),
  });
}

describe("POST /api/auth/oauth", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.isSameOriginMutation.mockReturnValue(true);
    mocks.signInWithOAuth.mockResolvedValue({
      data: { url: "https://provider.example/oauth" },
      error: null,
    });
    mocks.fetch.mockResolvedValue({ status: 302 });
  });

  it("passes the X label to Supabase's OAuth 2.0 provider and keeps next scoped", async () => {
    const response = await POST(
      request({
        locale: "en",
        intent: "sign-in",
        provider: "x",
        next: "/en/settings",
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.signInWithOAuth).toHaveBeenCalledWith({
      provider: "x",
      options: {
        redirectTo:
          "https://boardgame-taste.vercel.app/en/auth/callback?intent=sign-in&next=%2Fen%2Fsettings",
      },
    });
    expect(await response.json()).toMatchObject({
      ok: true,
      mode: "redirect",
      url: "https://provider.example/oauth",
    });
  });

  it("requires legal consent for social account creation", async () => {
    const response = await POST(
      request({
        locale: "en",
        intent: "sign-up",
        provider: "google",
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.signInWithOAuth).not.toHaveBeenCalled();
  });

  it("keeps disabled providers inside the app with a safe error", async () => {
    mocks.fetch.mockResolvedValue({ status: 400 });

    const response = await POST(
      request({
        locale: "en",
        intent: "sign-in",
        provider: "google",
      }),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      ok: false,
      code: "OAUTH_UNAVAILABLE",
    });
  });
});
