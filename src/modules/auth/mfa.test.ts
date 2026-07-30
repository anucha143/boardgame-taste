import { describe, expect, it } from "vitest";

import { requiresMfa } from "./mfa";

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

  it("fails closed when assurance cannot be verified", () => {
    expect(
      requiresMfa({
        data: null,
        error: new Error("unavailable"),
      }),
    ).toBe(true);
  });
});
