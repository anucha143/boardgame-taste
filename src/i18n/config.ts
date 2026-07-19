/** English is the only interface language supported by the public release. */
export const SUPPORTED_LOCALES = ["en"] as const;

export type Locale = (typeof SUPPORTED_LOCALES)[number];

export const DEFAULT_LOCALE: Locale = "en";
export const DEFAULT_TIME_ZONE = "Asia/Bangkok";

export const LOCALE_CONFIG = {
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
