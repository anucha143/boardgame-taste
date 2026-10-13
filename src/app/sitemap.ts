import type { MetadataRoute } from "next";
import { localizedPath, SUPPORTED_LOCALES } from "@/i18n";
import { siteOrigin } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  // Only stable public routes. Do not publish demo profiles or invented modified dates.
  const publicPaths = [
    "",
    "/discover",
    "/terms",
    "/privacy",
    "/community-guidelines",
    "/data-sources",
  ];
  return SUPPORTED_LOCALES.flatMap((locale) =>
    publicPaths.map((path) => ({
      url: new URL(localizedPath(locale, path || "/"), siteOrigin()).href,
    })),
  );
}
