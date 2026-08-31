export const LEGACY_ONBOARDING_STEP_KEY = "meeplemate-onboarding-step";

export function onboardingStepKey(accountId: string) {
  return `${LEGACY_ONBOARDING_STEP_KEY}:${accountId}`;
}

export function readOnboardingStep(
  storage: Pick<Storage, "getItem">,
  key: string,
  totalSteps: number,
) {
  const stored = storage.getItem(key);
  if (!stored) return 0;
  const parsed = Number(stored);
  return Number.isInteger(parsed) && parsed > 0 && parsed < totalSteps
    ? parsed
    : 0;
}
