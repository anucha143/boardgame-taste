import type { Metadata } from "next";

import { getMessages, localizedPath, type Locale } from "@/i18n";

export function siteOrigin(): string {
  return new URL(process.env.NEXT_PUBLIC_SITE_URL || "http://localhost:3000")
    .origin;
}

/** Use the same existing page copy for search and sharing previews. */
export function publicPageMetadata({
  locale,
  path,
  title,
  description,
}: {
  locale: Locale;
  path: string;
  title: string;
  description?: string;
}): Metadata {
  const url = new URL(localizedPath(locale, path || "/"), siteOrigin()).href;
  const siteName = getMessages(locale).brand.productName;
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      type: "website",
      url,
      siteName,
      title: `${title} · ${siteName}`,
      description,
      locale,
    },
    twitter: {
      card: "summary",
      title: `${title} · ${siteName}`,
      description,
    },
  };
}
