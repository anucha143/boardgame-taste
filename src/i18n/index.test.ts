import { describe, expect, it } from "vitest";

import { getMessages, isLocale, localizedPath, translate } from "./index";

describe("i18n", () => {
  it("loads the English catalog", () => {
    expect(getMessages("en").brand.productName).toBe("BoardgameTaste");
  });

  it("keeps auth copy readable and explains confirmation delivery failures", () => {
    const auth = getMessages("en").auth;
    expect(auth.signingIn).toBe("Signing in...");
    expect(auth.passwordSignUpError).toContain("confirmation email");
    expect(auth.resendConfirmation).toBe("Resend confirmation email");
    expect(auth.emailLinkDescription).not.toMatch(/[ÃÂâ]/);
  });

  it("interpolates typed parameters", () => {
    expect(translate("en", "dashboard.greeting", { name: "Mai" })).toBe(
      "Hello, Mai",
    );
  });

  it("validates locales and creates locale-prefixed paths", () => {
    expect(isLocale("th")).toBe(false);
    expect(isLocale("jp")).toBe(false);
    expect(localizedPath("en", "/discover")).toBe("/en/discover");
  });
});
