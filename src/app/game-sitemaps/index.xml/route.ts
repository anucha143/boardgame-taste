import { GAME_SITEMAP_PAGE_SIZE } from "@/lib/catalog-sitemap";
import { getSiteUrl } from "@/lib/seo";
import { createAdminClient } from "@/lib/supabase/admin.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const admin = createAdminClient();
  if (!admin) {
    return new Response("Sitemap storage is unavailable", {
      status: 503,
      headers: { "cache-control": "no-store" },
    });
  }

  const result = await admin
    .from("games")
    .select("bgg_id", { count: "exact", head: true });
  if (result.error) {
    return new Response("Catalog sitemap index could not be generated", {
      status: 503,
      headers: { "cache-control": "no-store" },
    });
  }

  const pageCount = Math.ceil((result.count ?? 0) / GAME_SITEMAP_PAGE_SIZE);
  const origin = getSiteUrl().origin;
  const entries = Array.from({ length: pageCount }, (_, index) => {
    const location = `${origin}/game-sitemaps/${index + 1}.xml`;
    return `<sitemap><loc>${location}</loc></sitemap>`;
  }).join("");
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</sitemapindex>`;

  return new Response(body, {
    headers: {
      "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "content-type": "application/xml; charset=utf-8",
    },
  });
}
