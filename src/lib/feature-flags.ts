export function isPhase3PresentationEnabled(
  value = process.env.NEXT_PUBLIC_PHASE3_PRESENTATION_ENABLED,
) {
  return value === "1";
}
