import type { MetadataRoute } from "next";

import { getSiteUrl } from "@/lib/seo";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = getSiteUrl().origin;
  const publicPaths = [
    "",
    "/discover",
    "/terms",
    "/privacy",
    "/community-guidelines",
    "/data-sources",
  ];
  return publicPaths.map((path) => ({
    url: `${base}/en${path}`,
    lastModified: new Date("2026-08-12T00:00:00.000Z"),
    changeFrequency:
      path === "/discover" ? ("daily" as const) : ("monthly" as const),
    priority: path === "" ? 1 : path === "/discover" ? 0.8 : 0.5,
  }));
}
