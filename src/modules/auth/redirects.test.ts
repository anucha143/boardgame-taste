import { describe, expect, it } from "vitest";

import { authCallbackUrl, safeAuthNext } from "./redirects";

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
});
