import { describe, expect, it } from "vitest";

import {
  authCallbackUrl,
  authStatusCallbackPath,
  safeAuthNext,
} from "./redirects";

describe("auth redirects", () => {
  it("keeps only locale-scoped destinations", () => {
    expect(safeAuthNext("en", "/en/settings?section=privacy")).toBe(
      "/en/settings?section=privacy",
    );
    expect(safeAuthNext("en", "https://attacker.example/en/home")).toBe(
      undefined,
    );
    expect(safeAuthNext("en", "//attacker.example/en/home")).toBe(undefined);
  });

  it("builds the dynamic callback without reflecting an unsafe destination", () => {
    const callback = new URL(
      authCallbackUrl({
        origin: "https://boardgametaste.example",
        locale: "en",
        intent: "sign-up",
        provider: "google",
        consent: "signed-ticket",
        next: "https://attacker.example",
      }),
    );

    expect(callback.pathname).toBe("/en/auth/callback");
    expect(callback.searchParams.get("provider")).toBe("google");
    expect(callback.searchParams.get("consent")).toBe("signed-ticket");
    expect(callback.searchParams.has("next")).toBe(false);
  });

  it("re-enters account-status routing after MFA before using next", () => {
    const next = authStatusCallbackPath({
      origin: "https://boardgametaste.example",
      locale: "en",
      intent: "sign-in",
      next: "/en/settings",
    });
    const callback = new URL(next, "https://boardgametaste.example");

    expect(callback.pathname).toBe("/en/auth/callback");
    expect(callback.searchParams.get("password")).toBe("1");
    expect(callback.searchParams.get("next")).toBe("/en/settings");
  });
});
