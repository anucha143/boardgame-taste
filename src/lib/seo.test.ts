import { afterEach, describe, expect, it, vi } from "vitest";
import sitemap from "@/app/sitemap";
import robots from "@/app/robots";
import { publicPageMetadata } from "./seo";

afterEach(() => vi.unstubAllEnvs());

describe("public SEO metadata", () => {
  it("uses route-specific absolute canonicals and preserves supplied copy", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com/");
    for (const path of [
      "",
      "/discover",
      "/games/123",
      "/u/player",
      "/privacy",
    ]) {
      const metadata = publicPageMetadata({
        locale: "en",
        path,
        title: "Original title",
        description: "Original copy",
      });
      expect(metadata.alternates?.canonical).toBe(
        `https://example.com/en${path}`,
      );
      expect(metadata.title).toBe("Original title");
      expect(metadata.description).toBe("Original copy");
      expect(metadata.openGraph).toMatchObject({
        url: metadata.alternates?.canonical,
        description: "Original copy",
      });
    }
  });

  it("lists only stable public pages, without sample profiles or fabricated dates", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com/");
    const entries = sitemap();
    expect(entries.map((entry) => entry.url)).toEqual([
      "https://example.com/en",
      "https://example.com/en/discover",
      "https://example.com/en/terms",
      "https://example.com/en/privacy",
      "https://example.com/en/community-guidelines",
      "https://example.com/en/data-sources",
    ]);
    expect(entries.every((entry) => entry.lastModified === undefined)).toBe(
      true,
    );
  });

  it("allows public API rendering and crawling pages with noindex", () => {
    vi.stubEnv("NEXT_PUBLIC_SITE_URL", "https://example.com/");
    expect(robots()).toEqual({
      rules: [
        {
          userAgent: "*",
          allow: ["/", "/api/catalog/", "/api/profiles/"],
          disallow: ["/api/"],
        },
      ],
      sitemap: "https://example.com/sitemap.xml",
    });
  });
});
