// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  isSameOriginMutation: vi.fn(),
  resend: vi.fn(),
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
    client: { auth: { resend: mocks.resend } },
    applyTo: mocks.applyTo,
  }),
}));

import { POST } from "./route";

function request(body: unknown) {
  return new NextRequest(
    "https://boardgame-taste.vercel.app/api/auth/resend-confirmation",
    {
      method: "POST",
      headers: {
        "content-type": "application/json",
        origin: "https://boardgame-taste.vercel.app",
      },
      body: JSON.stringify(body),
    },
  );
}

describe("POST /api/auth/resend-confirmation", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.isSameOriginMutation.mockReturnValue(true);
    mocks.resend.mockResolvedValue({ error: null });
  });

  it("requests a signup confirmation with a scoped callback", async () => {
    const response = await POST(
      request({
        email: "player@example.com",
        locale: "en",
        next: "/en/settings",
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.resend).toHaveBeenCalledWith({
      type: "signup",
      email: "player@example.com",
      options: {
        emailRedirectTo:
          "https://boardgame-taste.vercel.app/en/auth/callback?intent=sign-up&next=%2Fen%2Fsettings",
      },
    });
    expect(await response.json()).toMatchObject({
      ok: true,
      mode: "accepted",
    });
  });

  it("returns a safe provider failure without exposing the provider message", async () => {
    mocks.resend.mockResolvedValue({
      error: { status: 503, message: "SMTP credentials are invalid" },
    });

    const response = await POST(
      request({ email: "player@example.com", locale: "en" }),
    );

    expect(response.status).toBe(503);
    expect(await response.json()).toMatchObject({
      ok: false,
      code: "AUTH_CONFIRMATION_RESEND_FAILED",
    });
  });
});
