import { describe, expect, it } from "vitest";

import { getFreshAuthenticatorAssurance, requiresMfa } from "./mfa";

describe("getFreshAuthenticatorAssurance", () => {
  it("passes the current JWT so Auth refreshes factors for stale sessions", async () => {
    const getAuthenticatorAssuranceLevel = vi.fn().mockResolvedValue({
      data: { currentLevel: "aal1", nextLevel: "aal2" },
      error: null,
    });

    const assurance = await getFreshAuthenticatorAssurance({
      getSession: vi.fn().mockResolvedValue({
        data: { session: { access_token: "validated-access-jwt" } },
        error: null,
      }),
      mfa: { getAuthenticatorAssuranceLevel },
    });

    expect(getAuthenticatorAssuranceLevel).toHaveBeenCalledWith(
      "validated-access-jwt",
    );
    expect(requiresMfa(assurance)).toBe(true);
  });

  it("fails closed when the access token cannot be obtained", async () => {
    const assurance = await getFreshAuthenticatorAssurance({
      getSession: vi.fn().mockResolvedValue({
        data: { session: null },
        error: null,
      }),
      mfa: { getAuthenticatorAssuranceLevel: vi.fn() },
    });

    expect(requiresMfa(assurance)).toBe(true);
  });
});

describe("requiresMfa", () => {
  it("requires a challenge when a verified factor can raise the session to AAL2", () => {
    expect(
      requiresMfa({
        data: { currentLevel: "aal1", nextLevel: "aal2" },
        error: null,
      }),
    ).toBe(true);
  });

  it("allows a completed AAL2 session", () => {
    expect(
      requiresMfa({
        data: { currentLevel: "aal2", nextLevel: "aal2" },
        error: null,
      }),
    ).toBe(false);
  });

  it("allows AAL1 only when no higher assurance level is available", () => {
    expect(
      requiresMfa({
        data: { currentLevel: "aal1", nextLevel: "aal1" },
        error: null,
      }),
    ).toBe(false);
  });

  it.each([
    {
      data: null,
      error: new Error("unavailable"),
    },
    {
      data: { currentLevel: null, nextLevel: "aal2" },
      error: null,
    },
    {
      data: { currentLevel: "aal2", nextLevel: "aal1" },
      error: null,
    },
    {
      data: { currentLevel: "unexpected", nextLevel: "aal2" },
      error: null,
    },
  ])("fails closed for an invalid or stale assurance state", (assurance) => {
    expect(requiresMfa(assurance)).toBe(true);
  });
});
