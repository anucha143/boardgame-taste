// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  isSameOriginMutation: vi.fn(),
  signInWithPassword: vi.fn(),
  signUp: vi.fn(),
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
        signInWithPassword: mocks.signInWithPassword,
        signUp: mocks.signUp,
      },
    },
    applyTo: mocks.applyTo,
  }),
}));

import { POST } from "./route";

function request(body: unknown) {
  return new NextRequest(
    "https://boardgame-taste.vercel.app/api/auth/password",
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

describe("POST /api/auth/password", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.isSameOriginMutation.mockReturnValue(true);
    mocks.signInWithPassword.mockResolvedValue({
      data: { session: { access_token: "session" } },
      error: null,
    });
    mocks.signUp.mockResolvedValue({
      data: { user: { id: "user-1" }, session: { access_token: "session" } },
      error: null,
    });
  });

  it("rejects a password without the required character classes", async () => {
    const response = await POST(
      request({
        email: "player@example.com",
        locale: "en",
        intent: "sign-up",
        password: "weakpassword",
        passwordConfirmation: "weakpassword",
        agreementsAccepted: true,
      }),
    );

    expect(response.status).toBe(400);
    expect(mocks.signUp).not.toHaveBeenCalled();
  });

  it("lets existing accounts sign in without applying the signup policy again", async () => {
    const response = await POST(
      request({
        email: "player@example.com",
        locale: "en",
        intent: "sign-in",
        password: "legacy-password",
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: "player@example.com",
      password: "legacy-password",
    });
  });

  it("signs in with a password and returns a callback destination", async () => {
    const response = await POST(
      request({
        email: "player@example.com",
        locale: "en",
        intent: "sign-in",
        password: "StrongPass1",
        next: "/en/settings",
      }),
    );

    expect(response.status).toBe(200);
    expect(mocks.signInWithPassword).toHaveBeenCalledWith({
      email: "player@example.com",
      password: "StrongPass1",
    });
    expect(await response.json()).toMatchObject({
      ok: true,
      mode: "authenticated",
      redirectTo:
        "https://boardgame-taste.vercel.app/en/auth/callback?intent=sign-in&password=1&next=%2Fen%2Fsettings",
    });
  });

  it("passes current consent metadata to password account creation", async () => {
    const response = await POST(
      request({
        email: "new-player@example.com",
        locale: "en",
        intent: "sign-up",
        password: "StrongPass1",
        passwordConfirmation: "StrongPass1",
        agreementsAccepted: true,
      }),
    );

    expect(response.status).toBe(201);
    const signup = mocks.signUp.mock.calls[0]?.[0];
    expect(signup).toMatchObject({
      email: "new-player@example.com",
      password: "StrongPass1",
    });
    expect(signup.options.data).toMatchObject({
      terms_version: "2026-07-30",
      privacy_version: "2026-07-30",
    });
  });

  it("reports email confirmation only when Supabase returns a user without a session", async () => {
    mocks.signUp.mockResolvedValue({
      data: { user: { id: "user-1" }, session: null },
      error: null,
    });

    const response = await POST(
      request({
        email: "new-player@example.com",
        locale: "en",
        intent: "sign-up",
        password: "StrongPass1",
        passwordConfirmation: "StrongPass1",
        agreementsAccepted: true,
      }),
    );

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({
      ok: true,
      mode: "email-confirmation-required",
    });
  });

  it("does not claim confirmation succeeded when Supabase rejects signup", async () => {
    mocks.signUp.mockResolvedValue({
      data: { user: null, session: null },
      error: { status: 503, message: "Error sending confirmation email" },
    });

    const response = await POST(
      request({
        email: "new-player@example.com",
        locale: "en",
        intent: "sign-up",
        password: "StrongPass1",
        passwordConfirmation: "StrongPass1",
        agreementsAccepted: true,
      }),
    );

    expect(response.status).toBe(400);
    const body = await response.json();
    expect(body).toMatchObject({
      ok: false,
      code: "AUTH_SIGNUP_FAILED",
    });
    expect(JSON.stringify(body)).not.toContain("Error sending confirmation");
  });
});
