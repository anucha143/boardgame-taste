import { describe, expect, it } from "vitest";

import { onboardingStepKey, readOnboardingStep } from "./progress";

describe("onboarding progress", () => {
  it("uses a different key for every account", () => {
    expect(onboardingStepKey("new-user")).not.toBe(
      onboardingStepKey("deleted-user"),
    );
  });

  it("ignores invalid or completed steps", () => {
    expect(readOnboardingStep({ getItem: () => "2" }, "key", 6)).toBe(2);
    expect(readOnboardingStep({ getItem: () => "6" }, "key", 6)).toBe(0);
    expect(readOnboardingStep({ getItem: () => "bad" }, "key", 6)).toBe(0);
  });
});
