export type ComplexityLevel =
  "light" | "easy" | "medium" | "heavy" | "very-heavy";

export interface ComplexityBand {
  level: ComplexityLevel;
  label: string;
  min: number;
  max: number;
}

export const COMPLEXITY_BANDS: readonly ComplexityBand[] = [
  { level: "light", label: "Light", min: 0, max: 1.5 },
  { level: "easy", label: "Easy to learn", min: 1.5, max: 2.5 },
  { level: "medium", label: "Medium", min: 2.5, max: 3.5 },
  { level: "heavy", label: "Heavy", min: 3.5, max: 4.25 },
  { level: "very-heavy", label: "Very heavy", min: 4.25, max: 5.01 },
] as const;

export function getComplexityBand(value: number): ComplexityBand {
  const normalized = Number.isFinite(value)
    ? Math.min(5, Math.max(0, value))
    : 0;
  return (
    COMPLEXITY_BANDS.find(
      (band) => normalized >= band.min && normalized < band.max,
    ) ?? COMPLEXITY_BANDS[COMPLEXITY_BANDS.length - 1]!
  );
}
