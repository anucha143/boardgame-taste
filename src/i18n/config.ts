/** Locales intentionally supported by the first public release. */
export const SUPPORTED_LOCALES = ["th", "en"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "th";
export const DEFAULT_TIME_ZONE = "Asia/Bangkok";
export const LOCALE_COOKIE_NAME = "locale";

export const LOCALE_CONFIG = {
  th: {
    tag: "th-TH",
    languageName: "ไทย",
    direction: "ltr",
  },
  en: {
    tag: "en-US",
    languageName: "English",
    direction: "ltr",
  },
} as const satisfies Record<
  Locale,
  { tag: string; languageName: string; direction: "ltr" | "rtl" }
>;

/**
 * Components should resolve this message key instead of embedding a product
 * name. It keeps the working title replaceable without a repository-wide edit.
 */
export const PRODUCT_NAME_KEY = "brand.productName" as const;
export const PRODUCT_SHORT_NAME_KEY = "brand.productShortName" as const;

export function getLocaleTag(locale: Locale): string {
  return LOCALE_CONFIG[locale].tag;
}

export function getTextDirection(locale: Locale): "ltr" | "rtl" {
  return LOCALE_CONFIG[locale].direction;
}
