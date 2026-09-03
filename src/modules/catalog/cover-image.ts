/** Shared by Node and the thin Worker. Source comes only from cached catalog data. */
export async function catalogCoverResponse(
  source: string | null | undefined,
): Promise<Response> {
  if (!source) return new Response(null, { status: 404 });
  try {
    const url = new URL(source);
    if (
      url.protocol !== "https:" ||
      url.hostname !== "cf.geekdo-images.com" ||
      url.port ||
      url.username ||
      url.password
    )
      return new Response(null, { status: 404 });
    const response = await fetch(url, {
      redirect: "manual",
      signal: AbortSignal.timeout(6000),
    });
    const type = response.headers.get("content-type")?.split(";")[0].trim();
    if (
      !response.ok ||
      !response.body ||
      !type ||
      !["image/jpeg", "image/png", "image/webp"].includes(type)
    )
      return new Response(null, { status: 502 });
    const reader = response.body.getReader();
    const chunks: Uint8Array[] = [];
    let length = 0;
    for (;;) {
      const item = await reader.read();
      if (item.done) break;
      length += item.value.byteLength;
      if (length > 2 * 1024 * 1024) {
        await reader.cancel();
        return new Response(null, { status: 413 });
      }
      chunks.push(item.value);
    }
    const bytes = new Uint8Array(length);
    let offset = 0;
    for (const chunk of chunks) {
      bytes.set(chunk, offset);
      offset += chunk.length;
    }
    return new Response(bytes, {
      headers: {
        "content-type": type,
        "cache-control": "public, max-age=3600",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return new Response(null, { status: 502 });
  }
}
