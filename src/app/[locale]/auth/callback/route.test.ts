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
  signOut: vi.fn(),
  adminDeleteUser: vi.fn(),
  adminRpc: vi.fn(),
  verifyOAuthConsentTicket: vi.fn(),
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
        signOut: mocks.signOut,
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
vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: () => ({
    from: () => ({
      select: () => ({
        eq: () => ({ maybeSingle: mocks.maybeSingle }),
      }),
    }),
    rpc: mocks.adminRpc,
    auth: { admin: { deleteUser: mocks.adminDeleteUser } },
  }),
}));
vi.mock("@/modules/auth/oauth-consent.server", () => ({
  isOAuthProvider: (value: string | null) =>
    ["google", "facebook", "x"].includes(value ?? ""),
  verifyOAuthConsentTicket: mocks.verifyOAuthConsentTicket,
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
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.adminDeleteUser.mockResolvedValue({ error: null });
    mocks.adminRpc.mockResolvedValue({ data: true, error: null });
    mocks.verifyOAuthConsentTicket.mockReturnValue({
      termsVersion: "2026-07-30",
      privacyVersion: "2026-07-30",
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

  it("activates a pending OAuth signup only after verifying consent", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: {
        account_status: "pending_consent",
        onboarding_completed_at: null,
      },
    });
    const response = await GET(
      request(
        "code=pkce-code&intent=sign-up&provider=google&consent=signed-ticket",
      ),
      context(),
    );

    expect(mocks.verifyOAuthConsentTicket).toHaveBeenCalledWith(
      "signed-ticket",
      "google",
    );
    expect(mocks.adminRpc).toHaveBeenCalledWith("activate_oauth_signup", {
      p_user_id: "user-1",
      p_terms_version: "2026-07-30",
      p_privacy_version: "2026-07-30",
    });
    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/onboarding",
    );
  });

  it("removes an unconsented identity created from the sign-in page", async () => {
    mocks.maybeSingle.mockResolvedValue({
      data: {
        account_status: "pending_consent",
        onboarding_completed_at: null,
      },
    });
    mocks.verifyOAuthConsentTicket.mockReturnValue(null);
    const response = await GET(
      request("code=pkce-code&intent=sign-in&provider=google"),
      context(),
    );

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(mocks.adminDeleteUser).toHaveBeenCalledWith("user-1");
    expect(mocks.adminRpc).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe(
      "https://boardgame-taste.vercel.app/en/auth/sign-in?error=consent_required&provider=google",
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
