import type { MetadataRoute } from "next";

export default function sitemap(): MetadataRoute.Sitemap {
  const base = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000";
  const publicPaths = [
    "",
    "/discover",
    "/terms",
    "/privacy",
    "/community-guidelines",
    "/data-sources",
    "/u/anya-plays",
  ];
  return publicPaths.map((path) => ({
      url: `${base}/en${path}`,
      lastModified: new Date("2026-07-13T00:00:00.000Z"),
      changeFrequency: path.startsWith("/u/") ? ("weekly" as const) : ("monthly" as const),
      priority: path === "" ? 1 : path === "/discover" ? 0.8 : 0.5,
    }));
}
