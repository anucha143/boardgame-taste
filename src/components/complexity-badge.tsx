import { Gauge } from "lucide-react";

import { formatNumber } from "@/i18n/format";
import type { Locale } from "@/i18n";
import {
  getComplexityBand,
  type ComplexityLevel,
} from "@/modules/catalog/complexity";

const LEVEL_STYLES: Record<ComplexityLevel, string> = {
  light: "border-emerald-300 bg-emerald-100 text-emerald-950",
  easy: "border-lime-300 bg-lime-100 text-lime-950",
  medium: "border-amber-300 bg-amber-100 text-amber-950",
  heavy: "border-orange-300 bg-orange-100 text-orange-950",
  "very-heavy": "border-rose-300 bg-rose-100 text-rose-950",
};

export function ComplexityBadge({
  value,
  locale,
  compact = false,
}: {
  value: number;
  locale: Locale;
  compact?: boolean;
}) {
  if (!Number.isFinite(value) || value <= 0) return null;
  const band = getComplexityBand(value);
  const formatted = formatNumber(value, locale, {
    minimumFractionDigits: 1,
    maximumFractionDigits: 1,
  });

  return (
    <span
      className={`inline-flex items-center gap-1.5 rounded-full border font-bold ${LEVEL_STYLES[band.level]} ${
        compact ? "min-h-7 px-2.5 text-xs" : "min-h-10 px-3.5 text-sm"
      }`}
      aria-label={`Complexity ${band.label}, ${formatted} out of 5`}
      title={`BoardGameGeek weight: ${formatted} / 5`}
    >
      <Gauge aria-hidden="true" className={compact ? "size-3.5" : "size-4"} />
      <span>{band.label}</span>
      <span aria-hidden="true" className="opacity-75">
        {formatted}/5
      </span>
    </span>
  );
}
