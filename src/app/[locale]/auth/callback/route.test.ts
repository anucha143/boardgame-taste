// @vitest-environment node

import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  exchangeCodeForSession: vi.fn(),
  verifyOtp: vi.fn(),
  getUser: vi.fn(),
  getSession: vi.fn(),
  rpc: vi.fn(),
  assurance: vi.fn(),
  signOut: vi.fn(),
  createAdminClient: vi.fn(),
  adminMaybeSingle: vi.fn(),
  activateOAuthSignup: vi.fn(),
  deleteUser: vi.fn(),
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
      rpc: mocks.rpc,
    },
    applyTo: mocks.applyTo,
  }),
}));
vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: mocks.createAdminClient,
}));

import { GET } from "./route";
import { issueOAuthConsentTicket } from "@/modules/auth/oauth-consent.server";

function request(query: string) {
  return new NextRequest(
    `https://boardgametaste.example/en/auth/callback?${query}`,
  );
}

function context(locale = "en") {
  return { params: Promise.resolve({ locale }) };
}

function expectMfaStatusRedirect(response: Response, next: string) {
  const location = new URL(response.headers.get("location")!);
  expect(location.pathname).toBe("/en/auth/mfa");
  const statusCallback = new URL(
    location.searchParams.get("next")!,
    "https://boardgametaste.example",
  );
  expect(statusCallback.pathname).toBe("/en/auth/callback");
  expect(statusCallback.searchParams.get("password")).toBe("1");
  expect(statusCallback.searchParams.get("next")).toBe(next);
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
    mocks.rpc.mockResolvedValue({
      data: {
        accountStatus: "active",
        onboardingCompletedAt: "2026-07-30T00:00:00Z",
      },
      error: null,
    });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.createAdminClient.mockReturnValue(null);
    mocks.adminMaybeSingle.mockResolvedValue({
      data: {
        account_status: "active",
        onboarding_completed_at: "2026-07-30T00:00:00Z",
      },
      error: null,
    });
    mocks.activateOAuthSignup.mockResolvedValue({ data: true, error: null });
    mocks.deleteUser.mockResolvedValue({ error: null });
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
      "https://boardgametaste.example/en/home",
    );
  });

  it("verifies an email token hash and starts onboarding for a new account", async () => {
    mocks.rpc.mockResolvedValue({
      data: { accountStatus: "active", onboardingCompletedAt: null },
      error: null,
    });
    const response = await GET(
      request("token_hash=hash&type=email&intent=sign-up"),
      context(),
    );

    expect(mocks.verifyOtp).toHaveBeenCalledWith({
      token_hash: "hash",
      type: "email",
    });
    expect(response.headers.get("location")).toBe(
      "https://boardgametaste.example/en/onboarding",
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
      "https://boardgametaste.example/en/settings",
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
      "https://boardgametaste.example/en/auth/sign-up?error=invalid_or_expired&next=%2Fen%2Fsettings",
    );
  });

  it("reports an OAuth code exchange failure as a connected-account error", async () => {
    mocks.exchangeCodeForSession.mockResolvedValue({
      error: new Error("pkce verifier mismatch"),
    });

    const response = await GET(
      request("code=expired&intent=sign-up&provider=google"),
      context(),
    );

    expect(response.headers.get("location")).toBe(
      "https://boardgametaste.example/en/auth/sign-up?error=oauth_failed&provider=google",
    );
  });

  it("requires the second factor then re-enters account-status routing", async () => {
    mocks.assurance.mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });
    const response = await GET(
      request("code=pkce-code&next=%2Fen%2Fsettings"),
      context(),
    );

    expectMfaStatusRedirect(response, "/en/settings");
    expect(mocks.assurance).toHaveBeenCalledWith("fresh-access-jwt");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("fails closed to MFA when assurance cannot be established", async () => {
    mocks.assurance.mockResolvedValue({
      data: null,
      error: new Error("Auth assurance unavailable"),
    });
    const response = await GET(
      request("password=1&next=%2Fen%2Fsettings"),
      context(),
    );

    expectMfaStatusRedirect(response, "/en/settings");
    expect(mocks.rpc).not.toHaveBeenCalled();
  });

  it("activates a pending OAuth signup only with a valid consent ticket", async () => {
    mocks.createAdminClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({ maybeSingle: mocks.adminMaybeSingle }),
        }),
      }),
      rpc: mocks.activateOAuthSignup,
      auth: { admin: { deleteUser: mocks.deleteUser } },
    });
    mocks.adminMaybeSingle.mockResolvedValue({
      data: {
        account_status: "pending_consent",
        onboarding_completed_at: null,
      },
      error: null,
    });
    const ticket = issueOAuthConsentTicket("google");

    const response = await GET(
      request(
        `code=pkce-code&intent=sign-up&provider=google&consent=${encodeURIComponent(ticket)}`,
      ),
      context(),
    );

    expect(mocks.activateOAuthSignup).toHaveBeenCalledWith(
      "activate_oauth_signup",
      expect.objectContaining({
        p_user_id: "user-1",
        p_terms_version: "2026-07-30",
        p_privacy_version: "2026-07-30",
      }),
    );
    expect(response.headers.get("location")).toBe(
      "https://boardgametaste.example/en/onboarding",
    );
  });

  it("deletes an unconsented pending OAuth identity before redirecting", async () => {
    mocks.createAdminClient.mockReturnValue({
      from: () => ({
        select: () => ({
          eq: () => ({ maybeSingle: mocks.adminMaybeSingle }),
        }),
      }),
      rpc: mocks.activateOAuthSignup,
      auth: { admin: { deleteUser: mocks.deleteUser } },
    });
    mocks.adminMaybeSingle.mockResolvedValue({
      data: {
        account_status: "pending_consent",
        onboarding_completed_at: null,
      },
      error: null,
    });

    const response = await GET(
      request("code=pkce-code&intent=sign-in&provider=google"),
      context(),
    );

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(mocks.deleteUser).toHaveBeenCalledWith("user-1");
    expect(response.headers.get("location")).toBe(
      "https://boardgametaste.example/en/auth/sign-in?error=consent_required&provider=google",
    );
  });

  it("signs out a suspended profile instead of routing it to member pages", async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        accountStatus: "suspended",
        onboardingCompletedAt: "2026-07-30T00:00:00Z",
      },
      error: null,
    });

    const response = await GET(request("password=1"), context());

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(response.headers.get("location")).toBe(
      "https://boardgametaste.example/en/auth/sign-in?error=invalid_or_expired",
    );
  });

  it("fails closed when the owner-only account status is unavailable", async () => {
    mocks.rpc.mockResolvedValue({
      data: null,
      error: { code: "PGRST202" },
    });

    const response = await GET(request("password=1"), context());

    expect(mocks.signOut).toHaveBeenCalledOnce();
    expect(response.headers.get("location")).toBe(
      "https://boardgametaste.example/en/auth/sign-in?error=invalid_or_expired",
    );
  });

  it("routes a deleting profile to the standalone recovery screen", async () => {
    mocks.rpc.mockResolvedValue({
      data: {
        accountStatus: "deleting",
        onboardingCompletedAt: "2026-07-30T00:00:00Z",
      },
      error: null,
    });

    const response = await GET(request("password=1"), context());

    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.rpc).toHaveBeenCalledWith("get_own_account_status");
    expect(response.headers.get("location")).toBe(
      "https://boardgametaste.example/en/settings?section=account&deletion=pending",
    );
  });
});
