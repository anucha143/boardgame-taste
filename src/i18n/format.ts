import {
  DEFAULT_TIME_ZONE,
  getLocaleTag,
  type Locale,
} from "./config";

type DateInput = Date | string | number;

export function formatDate(
  value: DateInput,
  locale: Locale,
  options: Intl.DateTimeFormatOptions = {},
): string {
  return new Intl.DateTimeFormat(getLocaleTag(locale), {
    timeZone: DEFAULT_TIME_ZONE,
    day: "numeric",
    month: "short",
    year: "numeric",
    ...options,
  }).format(new Date(value));
}

export function formatNumber(
  value: number,
  locale: Locale,
  options: Intl.NumberFormatOptions = {},
): string {
  return new Intl.NumberFormat(getLocaleTag(locale), options).format(value);
}

export function formatDuration(minutes: number, locale: Locale): string {
  const safeMinutes = Math.max(0, Math.round(minutes));
  const hours = Math.floor(safeMinutes / 60);
  const remainder = safeMinutes % 60;

  if (locale === "th") {
    if (hours === 0) return `${formatNumber(remainder, locale)} นาที`;
    if (remainder === 0) return `${formatNumber(hours, locale)} ชม.`;
    return `${formatNumber(hours, locale)} ชม. ${formatNumber(remainder, locale)} นาที`;
  }

  if (hours === 0) return `${formatNumber(remainder, locale)} min`;
  if (remainder === 0) return `${formatNumber(hours, locale)} hr`;
  return `${formatNumber(hours, locale)} hr ${formatNumber(remainder, locale)} min`;
}

export function formatRelativeDate(value: DateInput, locale: Locale): string {
  const target = new Date(value);
  const today = new Date();
  const diffDays = Math.round(
    (Date.UTC(target.getFullYear(), target.getMonth(), target.getDate()) -
      Date.UTC(today.getFullYear(), today.getMonth(), today.getDate())) /
      86_400_000,
  );

  if (Math.abs(diffDays) <= 7) {
    return new Intl.RelativeTimeFormat(getLocaleTag(locale), {
      numeric: "auto",
    }).format(diffDays, "day");
  }

  return formatDate(target, locale);
}
