import { createAdminClient } from "@/lib/supabase/admin.server";
import {
  GAME_SITEMAP_PAGE_SIZE,
  MAX_GAME_SITEMAP_PAGES,
} from "@/lib/catalog-sitemap";
import { getSiteUrl } from "@/lib/seo";

export const runtime = "nodejs";
export const revalidate = 86_400;

const DATABASE_PAGE_SIZE = 1_000;

function xmlEscape(value: string) {
  return value.replace(
    /[&<>'"]/g,
    (character) =>
      ({
        "&": "&amp;",
        "<": "&lt;",
        ">": "&gt;",
        "'": "&apos;",
        '"': "&quot;",
      })[character]!,
  );
}

export async function GET(request: Request) {
  const match = new URL(request.url).pathname.match(
    /^\/game-sitemaps\/(\d+)\.xml$/,
  );
  const rawPage = match?.[1] ?? "";
  const page = /^\d+$/.test(rawPage) ? Number(rawPage) : 0;
  if (page < 1 || page > MAX_GAME_SITEMAP_PAGES) {
    return new Response("Not found", { status: 404 });
  }

  const admin = createAdminClient();
  if (!admin) {
    return new Response("Sitemap storage is unavailable", {
      status: 503,
      headers: { "cache-control": "no-store" },
    });
  }

  const pageOffset = (page - 1) * GAME_SITEMAP_PAGE_SIZE;
  const rows: Array<{ bgg_id: number; source_fetched_at: string }> = [];
  for (
    let batchOffset = 0;
    batchOffset < GAME_SITEMAP_PAGE_SIZE;
    batchOffset += DATABASE_PAGE_SIZE
  ) {
    const from = pageOffset + batchOffset;
    const result = await admin
      .from("games")
      .select("bgg_id,source_fetched_at")
      .order("bgg_id", { ascending: true })
      .range(from, from + DATABASE_PAGE_SIZE - 1);
    if (result.error) {
      return new Response("Catalog sitemap could not be generated", {
        status: 503,
        headers: { "cache-control": "no-store" },
      });
    }
    rows.push(...result.data);
    if (result.data.length < DATABASE_PAGE_SIZE) break;
  }

  const origin = getSiteUrl().origin;
  const entries = rows
    .map(
      (row) =>
        `<url><loc>${xmlEscape(`${origin}/en/games/${row.bgg_id}`)}</loc><lastmod>${xmlEscape(row.source_fetched_at)}</lastmod></url>`,
    )
    .join("");
  const body =
    `<?xml version="1.0" encoding="UTF-8"?>` +
    `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${entries}</urlset>`;

  return new Response(body, {
    headers: {
      "cache-control": "public, s-maxage=86400, stale-while-revalidate=604800",
      "content-type": "application/xml; charset=utf-8",
    },
  });
}
