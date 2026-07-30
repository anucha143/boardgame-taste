// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  isSameOriginMutation: vi.fn(),
  signInWithOtp: vi.fn(),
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
      auth: {
        signInWithOtp: mocks.signInWithOtp,
      },
    },
    applyTo: mocks.applyTo,
  }),
}));

import { POST } from "./route";

function request(body: unknown) {
  return new NextRequest(
    "https://boardgame-taste.vercel.app/api/auth/magic-link",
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

describe("POST /api/auth/magic-link", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.isSameOriginMutation.mockReturnValue(true);
    mocks.signInWithOtp.mockResolvedValue({ error: null });
  });

  it("signs in without creating an unknown account or attaching consent metadata", async () => {
    const response = await POST(
      request({
        email: "player@example.com",
        locale: "en",
        intent: "sign-in",
        next: "/en/settings",
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.signInWithOtp).toHaveBeenCalledWith({
      email: "player@example.com",
      options: {
        emailRedirectTo:
          "https://boardgame-taste.vercel.app/en/auth/callback?intent=sign-in&next=%2Fen%2Fsettings",
        shouldCreateUser: false,
      },
    });
  });

  it("creates an account only after current legal terms are accepted", async () => {
    const response = await POST(
      request({
        email: "new-player@example.com",
        locale: "en",
        intent: "sign-up",
        agreementsAccepted: true,
      }),
    );

    expect(response.status).toBe(200);
    const options = mocks.signInWithOtp.mock.calls[0]?.[0].options;
    expect(options).toMatchObject({
      shouldCreateUser: true,
      data: {
        terms_version: "2026-07-30",
        privacy_version: "2026-07-30",
      },
    });
    expect(options.data).not.toHaveProperty("age_confirmed");
  });

  it("rejects signup when legal acceptance is absent", async () => {
    const response = await POST(
      request({
        email: "new-player@example.com",
        locale: "en",
        intent: "sign-up",
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.signInWithOtp).not.toHaveBeenCalled();
  });

  it("returns an actionable rate-limit response from the email provider", async () => {
    mocks.signInWithOtp.mockResolvedValue({
      error: { status: 429, message: "rate limited" },
    });

    const response = await POST(
      request({
        email: "player@example.com",
        locale: "en",
        intent: "sign-in",
      }),
    );

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("60");
    await expect(response.json()).resolves.toMatchObject({
      code: "AUTH_RATE_LIMITED",
    });
  });

  it("does not disclose whether the sign-in address exists", async () => {
    mocks.signInWithOtp.mockResolvedValue({
      error: { status: 400, message: "Signups not allowed" },
    });

    const response = await POST(
      request({
        email: "unknown@example.com",
        locale: "en",
        intent: "sign-in",
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      ok: true,
      mode: "accepted",
    });
  });
});
