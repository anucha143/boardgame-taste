type PublicData = {
  primaryName?: string;
  description?: string | null;
  displayName?: string;
  username?: string;
  bio?: string;
  visibility?: string;
  games?: Array<{ bggId: number; title: string }>;
};

export function escapeHtml(value: string): string {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        character
      ]!,
  );
}

/** Render only the anonymous API's existing public projection, for all visitors. */
export async function publicPageResponse(
  request: Request,
  siteUrl: string,
  asset: Response,
  api: Response,
  kind: "game" | "profile",
) {
  const payload = (await api.json()) as { data?: PublicData };
  const data = payload.data;
  const ready =
    api.ok && !!data && !(kind === "profile" && data.visibility === "private");
  const status = ready
    ? 200
    : api.status === 404 || api.status === 400 || data?.visibility === "private"
      ? 404
      : 503;
  const title = ready
    ? ((kind === "game"
        ? data.primaryName
        : `${data.displayName} (@${data.username})`) ?? "BoardgameTaste")
    : status === 404
      ? "Not found"
      : "Temporarily unavailable";
  const description = ready
    ? ((kind === "game" ? data.description : data.bio) ?? "")
    : "";
  const path =
    kind === "profile" && data?.username
      ? `/en/u/${encodeURIComponent(data.username)}`
      : kind === "game" && ready
        ? `/en/games/${Number(new URL(request.url).pathname.split("/").filter(Boolean).at(-1))}`
        : new URL(request.url).pathname.replace(/\/$/, "");
  const canonical = new URL(path, siteUrl).href;
  const index = ready && (kind === "game" || data.visibility === "public");
  const head = `<title>${escapeHtml(title)} · BoardgameTaste</title><meta name="description" content="${escapeHtml(description)}"><meta name="robots" content="${index ? "index, follow" : "noindex, nofollow"}"><link rel="canonical" href="${escapeHtml(canonical)}"><meta property="og:title" content="${escapeHtml(title)} · BoardgameTaste"><meta property="og:description" content="${escapeHtml(description)}"><meta property="og:url" content="${escapeHtml(canonical)}"><meta property="og:type" content="${kind === "profile" ? "profile" : "website"}">`;
  const links =
    kind === "profile" && ready
      ? (data.games ?? [])
          .map(
            (game) =>
              `<li><a href="/en/games/${Number(game.bggId)}">${escapeHtml(game.title)}</a></li>`,
          )
          .join("")
      : "";
  const content = `<main id="main-content" class="mx-auto max-w-7xl px-4 py-9"><h1 class="text-3xl font-black">${escapeHtml(title)}</h1><p class="mt-4 whitespace-pre-line">${escapeHtml(description)}</p>${links ? `<ul>${links}</ul>` : ""}${kind === "game" && ready ? `<p><a href="https://boardgamegeek.com/boardgame/${Number(path.split("/").at(-1))}">Powered by BGG</a></p>` : ""}</main>`;
  if (!asset.ok || !asset.headers.get("content-type")?.includes("text/html"))
    return new Response("Temporarily unavailable", {
      status: 503,
      headers: { "cache-control": "no-store", "retry-after": "60" },
    });
  const rewritten = new HTMLRewriter()
    .on(
      'title, meta[name="description"], meta[name="robots"], link[rel="canonical"], meta[property^="og:"]',
      {
        element(element) {
          element.remove();
        },
      },
    )
    .on("head", {
      element(element) {
        element.append(head, { html: true });
      },
    })
    .on("#member-static-root", {
      element(element) {
        element.setInnerContent(content, { html: true });
      },
    })
    .transform(asset);
  const headers = new Headers(rewritten.headers);
  headers.set("cache-control", "private, no-store");
  headers.set("x-robots-tag", index ? "index, follow" : "noindex, nofollow");
  headers.delete("content-length");
  headers.delete("etag");
  headers.delete("last-modified");
  if (status === 503) headers.set("retry-after", "60");
  return new Response(request.method === "HEAD" ? null : rewritten.body, {
    status,
    headers,
  });
}
