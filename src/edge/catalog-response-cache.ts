// Only public, first-page catalog projections belong in this cache.
// Browser responses remain private; the edge copy expires after 60 seconds.
export async function catalogCacheKey(
  request: Request,
  parsed: { cursor?: string },
  namespace: string,
): Promise<Request | null> {
  if (
    request.method !== "GET" ||
    parsed.cursor ||
    request.headers.has("authorization") ||
    request.headers.has("cookie")
  )
    return null;
  const bytes = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(JSON.stringify([namespace, parsed])),
  );
  const hash = Array.from(new Uint8Array(bytes), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
  return new Request(new URL(`/__catalog-cache/v1/${hash}`, request.url));
}

export async function readCatalogCache(
  key: Request | null,
): Promise<Record<string, unknown> | null> {
  if (!key) return null;
  try {
    const cache = await caches.open("catalog-discovery-v1");
    const response = await cache.match(key);
    if (!response) return null;
    const stored = (await response.json()) as {
      expiresAt: number;
      body: Record<string, unknown>;
    };
    return stored.expiresAt > Date.now() ? stored.body : null;
  } catch {
    return null;
  }
}

export async function writeCatalogCache(
  key: Request,
  body: Record<string, unknown>,
): Promise<void> {
  try {
    const cache = await caches.open("catalog-discovery-v1");
    // Never retain a visitor's request ID in a shared entry.
    const publicBody = { ...body };
    delete publicBody.requestId;
    await cache.put(
      key,
      Response.json(
        { expiresAt: Date.now() + 60_000, body: publicBody },
        {
          headers: { "cache-control": "public, max-age=60" },
        },
      ),
    );
  } catch {
    /* Cache failures must not break discovery. */
  }
}
