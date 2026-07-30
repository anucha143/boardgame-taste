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

  it("returns identical public responses for every provider outcome", async () => {
    const outcomes = [
      { error: null },
      { error: { status: 400, message: "Signups not allowed" } },
      { error: { status: 429, message: "Address throttled" } },
      { error: { status: 503, message: "Provider unavailable" } },
    ];
    const publicResponses: Array<{
      status: number;
      cacheControl: string | null;
      retryAfter: string | null;
      body: unknown;
    }> = [];

    for (const outcome of outcomes) {
      mocks.signInWithOtp.mockResolvedValueOnce(outcome);
      const response = await POST(
        request({
          email: "player@example.com",
          locale: "en",
          intent: "sign-in",
        }),
      );
      const body = (await response.json()) as Record<string, unknown>;
      delete body.requestId;
      publicResponses.push({
        status: response.status,
        cacheControl: response.headers.get("cache-control"),
        retryAfter: response.headers.get("retry-after"),
        body,
      });
    }

    expect(publicResponses).toEqual(
      Array.from({ length: outcomes.length }, () => ({
        status: 200,
        cacheControl: "no-store",
        retryAfter: null,
        body: { ok: true, mode: "accepted" },
      })),
    );
  });
});
