import { describe, expect, it } from "vitest";

import { getMessages, isLocale, localizedPath, translate } from "./index";

describe("i18n", () => {
  it("keeps Thai and English catalogs on the same shape", () => {
    expect(Object.keys(getMessages("th"))).toEqual(Object.keys(getMessages("en")));
  });

  it("interpolates typed parameters", () => {
    expect(translate("en", "dashboard.greeting", { name: "Mai" })).toBe(
      "Hello, Mai",
    );
  });

  it("validates locales and creates locale-prefixed paths", () => {
    expect(isLocale("th")).toBe(true);
    expect(isLocale("jp")).toBe(false);
    expect(localizedPath("en", "/discover")).toBe("/en/discover");
  });
});
