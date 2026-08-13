// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  isSameOriginMutation: vi.fn(),
  signInWithOAuth: vi.fn(),
  issueOAuthConsentTicket: vi.fn(),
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
vi.mock("@/modules/auth/oauth-consent.server", () => ({
  issueOAuthConsentTicket: mocks.issueOAuthConsentTicket,
}));

import { POST } from "./route";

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
    mocks.issueOAuthConsentTicket.mockReturnValue("signed-consent-ticket");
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
          "https://boardgame-taste.vercel.app/en/auth/callback?intent=sign-in&provider=x&next=%2Fen%2Fsettings",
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

  it("carries server-signed consent through the OAuth callback URL", async () => {
    const response = await POST(
      request({
        locale: "en",
        intent: "sign-up",
        provider: "google",
        agreementsAccepted: true,
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.issueOAuthConsentTicket).toHaveBeenCalledWith("google");
    expect(mocks.signInWithOAuth).toHaveBeenCalledWith({
      provider: "google",
      options: {
        redirectTo:
          "https://boardgame-taste.vercel.app/en/auth/callback?intent=sign-up&provider=google&consent=signed-consent-ticket",
      },
    });
  });

  it("keeps unavailable providers inside the app with a safe error", async () => {
    mocks.signInWithOAuth.mockResolvedValue({
      data: { url: null },
      error: new Error("provider unavailable"),
    });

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
