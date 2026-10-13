import type { MetadataRoute } from "next";
import { siteOrigin } from "@/lib/seo";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        // Public API responses are needed to render the Cloudflare catalog/profile pages.
        allow: ["/", "/api/catalog/", "/api/profiles/"],
        disallow: ["/api/"],
      },
    ],
    sitemap: `${siteOrigin()}/sitemap.xml`,
  };
}
