import { afterEach, describe, expect, it, vi } from "vitest";

import { createClient, isServerSupabaseConfigured } from "./server";
import { getProtectedAccess } from "./protected-access.server";

vi.mock("./server", () => ({
  createClient: vi.fn(),
  isServerSupabaseConfigured: vi.fn(),
}));

function authClient({
  claims = { data: { claims: { sub: "user-1" } }, error: null },
  assurance = {
    data: { currentLevel: "aal2", nextLevel: "aal2" },
    error: null,
  },
}: {
  claims?: unknown;
  assurance?: unknown;
} = {}) {
  return {
    auth: {
      getClaims: vi.fn().mockResolvedValue(claims),
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: "validated-token" } },
        error: null,
      }),
      mfa: {
        getAuthenticatorAssuranceLevel: vi.fn().mockResolvedValue(assurance),
      },
    },
  };
}

describe("protected server access", () => {
  const originalMode = process.env.APP_DATA_MODE;

  afterEach(() => {
    process.env.APP_DATA_MODE = originalMode;
    vi.clearAllMocks();
  });

  it("keeps the fixture showcase available without hosted credentials", async () => {
    process.env.APP_DATA_MODE = "fixture";

    await expect(getProtectedAccess()).resolves.toEqual({ status: "fixture" });
    expect(createClient).not.toHaveBeenCalled();
  });

  it("fails closed when Supabase mode is incomplete", async () => {
    process.env.APP_DATA_MODE = "supabase";
    vi.mocked(isServerSupabaseConfigured).mockReturnValue(false);

    await expect(getProtectedAccess()).resolves.toEqual({
      status: "signed-out",
    });
  });

  it("rejects an unvalidated identity", async () => {
    process.env.APP_DATA_MODE = "supabase";
    vi.mocked(isServerSupabaseConfigured).mockReturnValue(true);
    vi.mocked(createClient).mockResolvedValue(
      authClient({
        claims: { data: { claims: null }, error: new Error("invalid") },
      }) as never,
    );

    await expect(getProtectedAccess()).resolves.toEqual({
      status: "signed-out",
    });
  });

  it("requires MFA when assurance is indeterminate", async () => {
    process.env.APP_DATA_MODE = "supabase";
    vi.mocked(isServerSupabaseConfigured).mockReturnValue(true);
    vi.mocked(createClient).mockResolvedValue(
      authClient({
        assurance: { data: null, error: new Error("aal unavailable") },
      }) as never,
    );

    await expect(getProtectedAccess()).resolves.toEqual({
      status: "mfa-required",
    });
  });

  it("requires MFA for an enrolled AAL1 session", async () => {
    process.env.APP_DATA_MODE = "supabase";
    vi.mocked(isServerSupabaseConfigured).mockReturnValue(true);
    vi.mocked(createClient).mockResolvedValue(
      authClient({
        assurance: {
          data: { currentLevel: "aal1", nextLevel: "aal2" },
          error: null,
        },
      }) as never,
    );

    await expect(getProtectedAccess()).resolves.toEqual({
      status: "mfa-required",
    });
  });

  it("authorizes only a validated session with sufficient assurance", async () => {
    process.env.APP_DATA_MODE = "supabase";
    vi.mocked(isServerSupabaseConfigured).mockReturnValue(true);
    const client = authClient();
    vi.mocked(createClient).mockResolvedValue(client as never);

    const access = await getProtectedAccess();

    expect(access).toEqual({ status: "authorized", supabase: client });
  });
});
