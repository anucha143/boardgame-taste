import { escapeHtml } from "./public-page";

const pageSize = 1000;
export async function catalogSitemap(
  request: Request,
  siteUrl: string,
  query: (path: string) => Promise<Response>,
  assets: (request: Request) => Promise<Response>,
) {
  const url = new URL(request.url);
  if (url.pathname === "/sitemaps/pages.xml") {
    url.pathname = "/sitemap.xml";
    return assets(new Request(url));
  }
  const pageMatch = /^\/sitemaps\/games\/(\d+)\.xml$/.exec(url.pathname);
  if (url.pathname !== "/sitemap.xml" && !pageMatch)
    return new Response("Not found", { status: 404 });
  try {
    const snapshotResponse = await query(
      "/rest/v1/bgg_catalog_snapshots?select=id,distinct_id_count&status=eq.active&limit=1",
    );
    if (!snapshotResponse.ok) throw new Error("Snapshot unavailable");
    const [snapshot] = (await snapshotResponse.json()) as Array<{
      id: string;
      distinct_id_count: number;
    }>;
    const count = Number(snapshot?.distinct_id_count ?? 0);
    if (!Number.isSafeInteger(count) || count < 0 || count > 50_000_000)
      throw new Error("Invalid catalog size");
    const pageCount = Math.ceil(count / pageSize);
    let xml;
    if (!pageMatch) {
      const paths = [
        "/sitemaps/pages.xml",
        ...Array.from(
          { length: pageCount },
          (_, page) => `/sitemaps/games/${page}.xml`,
        ),
      ];
      xml = `<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${paths.map((path) => `<sitemap><loc>${escapeHtml(new URL(path, siteUrl).href)}</loc></sitemap>`).join("")}</sitemapindex>`;
    } else {
      const page = Number(pageMatch[1]);
      if (!snapshot || !Number.isSafeInteger(page) || page >= pageCount)
        return new Response("Not found", { status: 404 });
      const params = new URLSearchParams({
        select: "bgg_id",
        snapshot_id: `eq.${snapshot.id}`,
        order: "bgg_id.asc",
        offset: String(page * pageSize),
        limit: String(pageSize),
      });
      const response = await query(`/rest/v1/bgg_catalog_items?${params}`);
      if (!response.ok) throw new Error("Catalog unavailable");
      const rows = (await response.json()) as Array<{ bgg_id: number }>;
      xml = `<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${rows
        .map((row) => {
          const id = Number(row.bgg_id);
          if (!Number.isSafeInteger(id) || id <= 0)
            throw new Error("Invalid game ID");
          return `<url><loc>${escapeHtml(new URL(`/en/games/${id}`, siteUrl).href)}</loc></url>`;
        })
        .join("")}</urlset>`;
    }
    return new Response(
      request.method === "HEAD"
        ? null
        : `<?xml version="1.0" encoding="UTF-8"?>${xml}`,
      {
        headers: {
          "content-type": "application/xml; charset=utf-8",
          "cache-control": "public, max-age=300",
        },
      },
    );
  } catch {
    return new Response("Sitemap temporarily unavailable", {
      status: 503,
      headers: { "cache-control": "no-store", "retry-after": "60" },
    });
  }
}
