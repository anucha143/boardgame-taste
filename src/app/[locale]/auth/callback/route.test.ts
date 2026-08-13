// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
  getUser: vi.fn(),
  getSession: vi.fn(),
  maybeSingle: vi.fn(),
  assurance: vi.fn(),
  applyTo: vi.fn((response: Response) => response),
}));

vi.mock("@/lib/supabase/server", () => ({
  createRouteClient: () => ({
    client: {
      auth: {
        exchangeCodeForSession: mocks.exchangeCodeForSession,
        verifyOtp: mocks.verifyOtp,
        getUser: mocks.getUser,
        getSession: mocks.getSession,
        mfa: {
          getAuthenticatorAssuranceLevel: mocks.assurance,
        },
      },
      from: () => ({
        select: () => ({
          maybeSingle: mocks.maybeSingle,
        }),
      }),
    },
    applyTo: mocks.applyTo,
  }),
}));

import { GET } from "./route";

function request(query: string) {
  return new NextRequest(
    `https://boardgame-taste.vercel.app/en/auth/callback?${query}`,
  );
}

function context(locale = "en") {
  return { params: Promise.resolve({ locale }) };
}

describe("GET /[locale]/auth/callback", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.exchangeCodeForSession.mockResolvedValue({ error: null });
    mocks.verifyOtp.mockResolvedValue({ error: null });
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-1" } },
      error: null,
    });
    mocks.getSession.mockResolvedValue({
      data: { session: { access_token: "fresh-access-jwt" } },
      error: null,
    });
    mocks.maybeSingle.mockResolvedValue({
      data: { onboarding_completed_at: "2026-07-30T00:00:00Z" },
    });
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal1" },
      error: null,
    });
  });

  it("exchanges a PKCE code and accepts only a locale-scoped next path", async () => {
    const response = await GET(
      request("code=pkce-code&next=https%3A%2F%2Fevil.example"),
      context(),
    );

    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("pkce-code");
    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/home",
    );
  });

  it("verifies an email token hash and starts onboarding for a new account", async () => {
    mocks.maybeSingle.mockResolvedValue({ data: null });
    const response = await GET(
      request("token_hash=hash&type=email&intent=sign-up"),
      context(),
    );

    expect(mocks.verifyOtp).toHaveBeenCalledWith({
      token_hash: "hash",
      type: "email",
    });
    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/onboarding",
    );
  });

  it("accepts a password-created session and routes through the same MFA check", async () => {
    const response = await GET(
      request("password=1&next=%2Fen%2Fsettings"),
      context(),
    );

    expect(mocks.getUser).toHaveBeenCalledOnce();
    expect(mocks.exchangeCodeForSession).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/settings",
    );
  });

  it("sends an account pending deletion to account settings", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: {
        account_status: "deleting",
        onboarding_completed_at: "2026-07-30T00:00:00Z",
      },
    });
    const response = await GET(request("code=pkce-code"), context());

    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/settings?section=account&deletion=pending",
    );
  });

  it("returns an expired-link recovery route without reflecting unsafe paths", async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({
      error: new Error("expired"),
    });
    const response = await GET(
      request("code=expired&intent=sign-up&next=%2Fen%2Fsettings"),
      context(),
    );

    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/auth/sign-up?error=invalid_or_expired&next=%2Fen%2Fsettings",
    );
  });

  it("requires the second factor before the protected destination", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });
    const response = await GET(
      request("code=pkce-code&next=%2Fen%2Fsettings"),
      context(),
    );

    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/auth/mfa?next=%2Fen%2Fsettings",
    );
    expect(mocks.assurance).toHaveBeenCalledWith("fresh-access-jwt");
    expect(mocks.maybeSingle).not.toHaveBeenCalled();
  });
});
