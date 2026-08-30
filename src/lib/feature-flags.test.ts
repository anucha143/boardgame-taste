import { describe, expect, it } from "vitest";

import { isPhase3PresentationEnabled } from "@/lib/feature-flags";

describe("isPhase3PresentationEnabled", () => {
  it("fails closed unless explicitly enabled", () => {
    expect(isPhase3PresentationEnabled(undefined)).toBe(false);
    expect(isPhase3PresentationEnabled("0")).toBe(false);
    expect(isPhase3PresentationEnabled("1")).toBe(true);
  });
});
