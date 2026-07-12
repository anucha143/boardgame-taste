import { DEFAULT_LOCALE, SUPPORTED_LOCALES, type Locale } from "./config";
import { en } from "./messages/en";
import { th } from "./messages/th";
import type {
  InterpolationValue,
  MessageKey,
  Messages,
  TranslateArguments,
} from "./types";

export * from "./config";
export type * from "./types";

const catalogs: Record<Locale, Messages> = { th, en };

export function isLocale(value: string | null | undefined): value is Locale {
  return SUPPORTED_LOCALES.includes(value as Locale);
}

export function resolveLocale(value: string | null | undefined): Locale {
  return isLocale(value) ? value : DEFAULT_LOCALE;
}

export function getMessages(locale: Locale): Messages {
  return catalogs[locale];
}

export function getMessage(locale: Locale, key: MessageKey): string {
  let value: unknown = catalogs[locale];
  for (const segment of key.split(".")) {
    if (!value || typeof value !== "object" || !(segment in value)) {
      throw new Error(`Missing message key: ${key} (${locale})`);
    }
    value = (value as Record<string, unknown>)[segment];
  }

  if (typeof value !== "string") {
    throw new Error(`Message key is not a string: ${key} (${locale})`);
  }

  return value;
}

export function translate<Key extends MessageKey>(
  locale: Locale,
  key: Key,
  ...[parameters]: TranslateArguments<Key>
): string {
  const message = getMessage(locale, key);
  if (!parameters) return message;

  return message.replace(/\{([^{}]+)\}/g, (match, name: string) => {
    const value = (parameters as Record<string, InterpolationValue>)[name];
    return value === undefined ? match : String(value);
  });
}

export function localizedPath(locale: Locale, path = ""): `/${Locale}${string}` {
  const normalized = path === "/" ? "" : path.startsWith("/") ? path : `/${path}`;
  return `/${locale}${normalized}`;
}
