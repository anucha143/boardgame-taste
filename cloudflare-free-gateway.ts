type BackendFetch = (request: Request) => Promise<Response>;

const dynamicPathPatterns = [
  /^\/_next(?:\/|$)/,
  /^\/api(?:\/|$)/,
  /^\/en\/auth\/(?:callback|mfa)(?:\/|$)/,
  /^\/en\/games(?:\/|$)/,
  /^\/en\/(?:moderation|report)(?:\/|$)/,
  /^\/en\/plays\/[^/]+\/edit(?:\/|$)/,
  /^\/en\/u(?:\/|$)/,
];

const hopByHopHeaders = [
  "connection",
  "keep-alive",
  "proxy-authenticate",
  "proxy-authorization",
  "te",
  "trailer",
  "transfer-encoding",
  "upgrade",
];

const mutationMethods = new Set(["POST", "PUT", "PATCH", "DELETE"]);

type CatalogSort =
  "relevance" | "rank" | "rating" | "name" | "year" | "complexity";

type CatalogRequest = {
  q: string;
  sort: CatalogSort;
  limit: number;
  cursor?: string;
  players?: number;
  maxMinutes?: number;
  complexity?: "light" | "easy" | "medium" | "heavy" | "very-heavy";
  type?: "boardgame" | "boardgameexpansion";
  category?: string;
  mechanic?: string;
};

type CursorPosition = {
  bggId: number;
  sortScore: number;
  rankKey: number;
  ratingKey: number;
  nameKey: string;
  yearKey: number;
  complexityKey: number;
};

type CatalogCursor = {
  v: 2;
  snapshotId: string;
  fingerprint: string;
  resultCount: number | null;
  detailCount: number;
  detailNewestAt: string | null;
  issuedAt: number;
  expiresAt: number;
  position: CursorPosition;
  sort: CatalogSort;
};

type DiscoveryRow = {
  bgg_id: number;
  primary_name: string;
  year_published: number | null;
  game_rank: number | null;
  average_rating: number | string | null;
  game_type: string;
  thumbnail_url: string | null;
  image_url: string | null;
  min_players: number | null;
  max_players: number | null;
  min_playtime_minutes: number | null;
  max_playtime_minutes: number | null;
  bgg_rating: number | string | null;
  complexity_weight: number | string | null;
  categories: unknown;
  mechanics: unknown;
  detail_available: boolean;
  detail_source_fetched_at: string | null;
  result_count: number | null;
  detail_count: number | null;
  detail_newest_at: string | null;
  sort_score: number;
  rank_key: number;
  rating_key: number | string;
  name_key: string;
  year_key: number;
  complexity_key: number | string;
};

const catalogSorts = new Set<CatalogSort>([
  "relevance",
  "rank",
  "rating",
  "name",
  "year",
  "complexity",
]);
const cursorTtlSeconds = 15 * 60;
const cursorDomain = "boardgame-taste:catalog-discovery:v2";
const complexityBounds = {
  light: [0, 1.5],
  easy: [1.5, 2.5],
  medium: [2.5, 3.5],
  heavy: [3.5, 4.25],
  "very-heavy": [4.25, 5],
} as const;

function thinJson(
  body: unknown,
  status: number,
  requestId: string,
  headers: Record<string, string> = {},
) {
  return Response.json(body, {
    status,
    headers: {
      "cache-control": "no-store",
      "x-content-type-options": "nosniff",
      "x-request-id": requestId,
      "x-boardgametaste-route": "thin-worker",
      ...headers,
    },
  });
}

function normalizeCatalogText(value: string) {
  return value.trim().replace(/\s+/g, " ").toLocaleLowerCase("en-US");
}

function boundedInteger(
  value: string | null,
  minimum: number,
  maximum: number,
  fallback?: number,
) {
  if (value === null) return fallback;
  const parsed = Number(value);
  return Number.isInteger(parsed) && parsed >= minimum && parsed <= maximum
    ? parsed
    : null;
}

function parseCatalogRequest(url: URL): CatalogRequest | null {
  const allowed = new Set([
    "q",
    "sort",
    "limit",
    "cursor",
    "players",
    "maxMinutes",
    "complexity",
    "type",
    "category",
    "mechanic",
  ]);
  if ([...url.searchParams.keys()].some((key) => !allowed.has(key)))
    return null;
  const q = normalizeCatalogText(url.searchParams.get("q") ?? "");
  const sortValue = url.searchParams.get("sort") ?? "relevance";
  const limit = boundedInteger(url.searchParams.get("limit"), 1, 48, 24);
  const players = boundedInteger(url.searchParams.get("players"), 1, 20);
  const maxMinutes = boundedInteger(
    url.searchParams.get("maxMinutes"),
    1,
    1440,
  );
  const complexity = url.searchParams.get("complexity");
  const type = url.searchParams.get("type");
  const cursor = url.searchParams.get("cursor")?.trim();
  const category = url.searchParams.get("category")?.trim();
  const mechanic = url.searchParams.get("mechanic")?.trim();
  if (
    q.length > 100 ||
    !catalogSorts.has(sortValue as CatalogSort) ||
    limit === null ||
    players === null ||
    maxMinutes === null ||
    (complexity && !(complexity in complexityBounds)) ||
    (type && type !== "boardgame" && type !== "boardgameexpansion") ||
    (cursor && (cursor.length > 2048 || !/^[A-Za-z0-9_-]+$/.test(cursor))) ||
    (category && category.length > 300) ||
    (mechanic && mechanic.length > 300)
  ) {
    return null;
  }
  return {
    q,
    sort: sortValue as CatalogSort,
    limit: limit ?? 24,
    ...(cursor ? { cursor } : {}),
    ...(players !== undefined ? { players } : {}),
    ...(maxMinutes !== undefined ? { maxMinutes } : {}),
    ...(complexity
      ? { complexity: complexity as CatalogRequest["complexity"] }
      : {}),
    ...(type ? { type: type as CatalogRequest["type"] } : {}),
    ...(category ? { category: normalizeCatalogText(category) } : {}),
    ...(mechanic ? { mechanic: normalizeCatalogText(mechanic) } : {}),
  };
}

function bytesToHex(bytes: Uint8Array) {
  return [...bytes]
    .map((value) => value.toString(16).padStart(2, "0"))
    .join("");
}

function bytesToBase64Url(bytes: Uint8Array) {
  let binary = "";
  for (const value of bytes) binary += String.fromCharCode(value);
  return btoa(binary)
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .replace(/=+$/, "");
}

function base64UrlToBytes(value: string) {
  const base64 = value.replaceAll("-", "+").replaceAll("_", "/");
  const padded = base64.padEnd(Math.ceil(base64.length / 4) * 4, "=");
  const binary = atob(padded);
  return Uint8Array.from(binary, (character) => character.charCodeAt(0));
}

async function sha256(value: string) {
  return new Uint8Array(
    await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value)),
  );
}

async function hmac(value: string, secret: string) {
  const key = await crypto.subtle.importKey(
    "raw",
    new TextEncoder().encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  return new Uint8Array(
    await crypto.subtle.sign("HMAC", key, new TextEncoder().encode(value)),
  );
}

function constantEqual(left: Uint8Array, right: Uint8Array) {
  if (left.length !== right.length) return false;
  let difference = 0;
  for (let index = 0; index < left.length; index += 1) {
    difference |= left[index]! ^ right[index]!;
  }
  return difference === 0;
}

async function fingerprint(request: CatalogRequest) {
  const canonical = JSON.stringify({
    q: request.q,
    sort: request.sort,
    limit: request.limit,
    players: request.players ?? null,
    maxMinutes: request.maxMinutes ?? null,
    complexity: request.complexity ?? null,
    type: request.type ?? null,
    category: request.category ?? null,
    mechanic: request.mechanic ?? null,
  });
  return bytesToHex(await sha256(canonical));
}

function validCursorPayload(value: unknown): value is CatalogCursor {
  if (!value || typeof value !== "object") return false;
  const cursor = value as Record<string, unknown>;
  const position = cursor.position as Record<string, unknown> | undefined;
  return (
    cursor.v === 2 &&
    typeof cursor.snapshotId === "string" &&
    /^[0-9a-f-]{36}$/i.test(cursor.snapshotId) &&
    typeof cursor.fingerprint === "string" &&
    /^[0-9a-f]{64}$/.test(cursor.fingerprint) &&
    (cursor.resultCount === null ||
      (Number.isInteger(cursor.resultCount) &&
        Number(cursor.resultCount) >= 0)) &&
    Number.isInteger(cursor.detailCount) &&
    Number(cursor.detailCount) >= 0 &&
    (cursor.detailNewestAt === null ||
      typeof cursor.detailNewestAt === "string") &&
    Number.isInteger(cursor.issuedAt) &&
    Number.isInteger(cursor.expiresAt) &&
    catalogSorts.has(cursor.sort as CatalogSort) &&
    Boolean(position) &&
    Number.isInteger(position?.bggId) &&
    Number(position?.bggId) > 0 &&
    [
      position?.sortScore,
      position?.rankKey,
      position?.ratingKey,
      position?.yearKey,
      position?.complexityKey,
    ].every((item) => typeof item === "number" && Number.isFinite(item)) &&
    typeof position?.nameKey === "string" &&
    position.nameKey.length <= 500
  );
}

async function encodeCursor(cursor: CatalogCursor, secret: string) {
  const payload = JSON.stringify(cursor);
  const signature = bytesToBase64Url(
    await hmac(`${cursorDomain}:${payload}`, secret),
  );
  return bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify({ ...cursor, signature })),
  );
}

async function decodeCursor(value: string, secret: string) {
  try {
    const decoded = new TextDecoder(undefined, {
      fatal: true,
      ignoreBOM: false,
    }).decode(base64UrlToBytes(value));
    const envelope = JSON.parse(decoded) as Record<string, unknown>;
    const signature = envelope.signature;
    delete envelope.signature;
    if (typeof signature !== "string" || !validCursorPayload(envelope))
      return null;
    const canonical = JSON.stringify(envelope);
    const expected = await hmac(`${cursorDomain}:${canonical}`, secret);
    const actual = base64UrlToBytes(signature);
    const now = Math.floor(Date.now() / 1000);
    if (
      !constantEqual(expected, actual) ||
      envelope.expiresAt <= now ||
      envelope.issuedAt > now + 60 ||
      envelope.expiresAt - envelope.issuedAt > cursorTtlSeconds
    ) {
      return null;
    }
    return envelope;
  } catch {
    return null;
  }
}

function supabaseBase(env: FreeGatewayEnv) {
  try {
    const url = new URL(env.SUPABASE_URL);
    return url.protocol === "https:" ? url.origin : null;
  } catch {
    return null;
  }
}

async function supabaseRequest(
  env: FreeGatewayEnv,
  path: string,
  init: RequestInit = {},
) {
  const base = supabaseBase(env);
  if (!base || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_UNAVAILABLE");
  }
  const headers = new Headers(init.headers);
  headers.set("apikey", env.SUPABASE_SERVICE_ROLE_KEY);
  headers.set("authorization", `Bearer ${env.SUPABASE_SERVICE_ROLE_KEY}`);
  headers.set("accept", "application/json");
  if (init.body) headers.set("content-type", "application/json");
  return fetch(new URL(path, base), { ...init, headers });
}

async function consumeThinRateLimit(
  request: Request,
  env: FreeGatewayEnv,
  bucket: string,
  limit: number,
) {
  if (!env.RATE_LIMIT_SECRET) throw new Error("RATE_LIMIT_UNAVAILABLE");
  const clientKey =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const keyHash = bytesToHex(await hmac(clientKey, env.RATE_LIMIT_SECRET));
  const now = Date.now();
  const windowMs = 60_000;
  const windowStart = Math.floor(now / windowMs) * windowMs;
  const response = await supabaseRequest(
    env,
    "/rest/v1/rpc/consume_api_rate_limit",
    {
      method: "POST",
      body: JSON.stringify({
        p_bucket: bucket,
        p_key_hash: keyHash,
        p_window_start: new Date(windowStart).toISOString(),
        p_expires_at: new Date(windowStart + windowMs * 2).toISOString(),
        p_limit: limit,
      }),
    },
  );
  if (!response.ok) throw new Error("RATE_LIMIT_UNAVAILABLE");
  return Boolean(await response.json());
}

function nullableNumber(value: unknown) {
  if (value === null || value === undefined) return null;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : null;
}

function taxonomyList(value: unknown) {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (!item || typeof item !== "object") return [];
    const row = item as Record<string, unknown>;
    return Number.isSafeInteger(Number(row.bggId)) &&
      typeof row.name === "string"
      ? [{ bggId: Number(row.bggId), name: row.name }]
      : [];
  });
}

function mapDiscoveryRow(row: DiscoveryRow) {
  return {
    bggId: Number(row.bgg_id),
    type:
      row.game_type === "boardgameexpansion"
        ? "boardgameexpansion"
        : "boardgame",
    primaryName: row.primary_name,
    yearPublished: nullableNumber(row.year_published),
    thumbnailUrl: row.thumbnail_url,
    imageUrl: row.image_url,
    minPlayers: nullableNumber(row.min_players),
    maxPlayers: nullableNumber(row.max_players),
    minPlaytimeMinutes: nullableNumber(row.min_playtime_minutes),
    maxPlaytimeMinutes: nullableNumber(row.max_playtime_minutes),
    bggRating: nullableNumber(row.bgg_rating),
    complexityWeight: nullableNumber(row.complexity_weight),
    categories: taxonomyList(row.categories),
    mechanics: taxonomyList(row.mechanics),
    gameRank: nullableNumber(row.game_rank),
    averageRating: nullableNumber(row.average_rating),
    bggUrl: `https://boardgamegeek.com/boardgame/${row.bgg_id}`,
    detailAvailable: Boolean(row.detail_available),
  };
}

async function loadCatalogSnapshot(env: FreeGatewayEnv, snapshotId?: string) {
  const query = snapshotId
    ? `id=eq.${encodeURIComponent(snapshotId)}&status=in.(active,retired)`
    : "status=eq.active&order=activated_at.desc&limit=1";
  const response = await supabaseRequest(
    env,
    `/rest/v1/bgg_catalog_snapshots?select=id,status,activated_at,source_fetched_at&${query}`,
  );
  if (!response.ok) throw new Error("CATALOG_DISCOVERY_UNAVAILABLE");
  const rows = (await response.json()) as Array<{
    id: string;
    activated_at: string | null;
    source_fetched_at: string;
  }>;
  return rows[0] ?? null;
}

async function enqueueThinHydration(env: FreeGatewayEnv, bggIds: number[]) {
  if (bggIds.length === 0) return;
  await supabaseRequest(env, "/rest/v1/rpc/enqueue_bgg_detail_hydration", {
    method: "POST",
    body: JSON.stringify({
      p_bgg_ids: bggIds,
      p_priority: 40,
      p_source: "discover_first_page",
    }),
  });
}

async function handleThinCatalogDiscovery(
  request: Request,
  env: FreeGatewayEnv,
  context?: ExecutionContext,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET") {
    return thinJson(
      { error: { code: "METHOD_NOT_ALLOWED" }, requestId },
      405,
      requestId,
    );
  }
  const parsed = parseCatalogRequest(new URL(request.url));
  if (!parsed) {
    return thinJson(
      {
        error: {
          code: "CATALOG_INPUT_INVALID",
          message: "The catalog discovery query is invalid.",
        },
        requestId,
      },
      400,
      requestId,
    );
  }
  if (!env.CATALOG_DISCOVERY_CURSOR_SECRET) {
    return thinJson(
      {
        error: {
          code: "CATALOG_DISCOVERY_UNAVAILABLE",
          message: "Game discovery is temporarily unavailable.",
        },
        requestId,
      },
      503,
      requestId,
    );
  }
  try {
    if (!(await consumeThinRateLimit(request, env, "catalog-discover", 60))) {
      return thinJson(
        {
          error: {
            code: "RATE_LIMITED",
            message: "Too many catalog queries. Try again shortly.",
          },
          requestId,
        },
        429,
        requestId,
        { "retry-after": "60" },
      );
    }
    const queryFingerprint = await fingerprint(parsed);
    const cursor = parsed.cursor
      ? await decodeCursor(parsed.cursor, env.CATALOG_DISCOVERY_CURSOR_SECRET)
      : null;
    if (parsed.cursor && (!cursor || cursor.fingerprint !== queryFingerprint)) {
      return thinJson(
        {
          error: {
            code: "CATALOG_INPUT_INVALID",
            message: "The catalog discovery cursor is invalid or expired.",
          },
          requestId,
        },
        400,
        requestId,
      );
    }
    const snapshot = await loadCatalogSnapshot(env, cursor?.snapshotId);
    if (!snapshot) throw new Error("CATALOG_DISCOVERY_UNAVAILABLE");
    const bounds = parsed.complexity
      ? complexityBounds[parsed.complexity]
      : undefined;
    const args: Record<string, unknown> = {
      p_snapshot_id: snapshot.id,
      p_query: parsed.q,
      p_sort: parsed.sort,
      p_limit: parsed.limit + 1,
      p_include_metadata: !cursor,
      ...(parsed.players !== undefined ? { p_players: parsed.players } : {}),
      ...(parsed.maxMinutes !== undefined
        ? { p_max_minutes: parsed.maxMinutes }
        : {}),
      ...(bounds
        ? { p_complexity_min: bounds[0], p_complexity_max: bounds[1] }
        : {}),
      ...(parsed.type ? { p_game_type: parsed.type } : {}),
      ...(parsed.category ? { p_category: parsed.category } : {}),
      ...(parsed.mechanic ? { p_mechanic: parsed.mechanic } : {}),
      ...(cursor
        ? {
            p_after_bgg_id: cursor.position.bggId,
            p_after_score: cursor.position.sortScore,
            p_after_rank: cursor.position.rankKey,
            p_after_rating: cursor.position.ratingKey,
            p_after_name: cursor.position.nameKey,
            p_after_year: cursor.position.yearKey,
            p_after_complexity: cursor.position.complexityKey,
          }
        : {}),
    };
    const response = await supabaseRequest(
      env,
      "/rest/v1/rpc/discover_bgg_catalog",
      { method: "POST", body: JSON.stringify(args) },
    );
    if (!response.ok) throw new Error("CATALOG_DISCOVERY_UNAVAILABLE");
    const rows = (await response.json()) as DiscoveryRow[];
    const hasNextPage = rows.length > parsed.limit;
    const visibleRows = hasNextPage ? rows.slice(0, parsed.limit) : rows;
    const first = rows[0];
    const resultCount =
      nullableNumber(first?.result_count) ?? cursor?.resultCount ?? 0;
    const detailCount =
      nullableNumber(first?.detail_count) ?? cursor?.detailCount ?? 0;
    const detailNewestAt =
      first?.detail_newest_at ?? cursor?.detailNewestAt ?? null;
    const snapshotAt = snapshot.activated_at ?? snapshot.source_fetched_at;
    const last = visibleRows.at(-1);
    const now = Math.floor(Date.now() / 1000);
    const nextCursor =
      hasNextPage && last
        ? await encodeCursor(
            {
              v: 2,
              snapshotId: snapshot.id,
              fingerprint: queryFingerprint,
              resultCount,
              detailCount,
              detailNewestAt,
              issuedAt: now,
              expiresAt: now + cursorTtlSeconds,
              sort: parsed.sort,
              position: {
                bggId: Number(last.bgg_id),
                sortScore: Number(last.sort_score),
                rankKey: Number(last.rank_key),
                ratingKey: Number(last.rating_key),
                nameKey: last.name_key,
                yearKey: Number(last.year_key),
                complexityKey: Number(last.complexity_key),
              },
            },
            env.CATALOG_DISCOVERY_CURSOR_SECRET,
          )
        : null;
    const hydrationIds = cursor
      ? []
      : visibleRows
          .filter((row) => !row.detail_available)
          .slice(0, 12)
          .map((row) => Number(row.bgg_id));
    const hydration = enqueueThinHydration(env, hydrationIds).catch(
      () => undefined,
    );
    if (context) context.waitUntil(hydration);
    else await hydration;
    const body = {
      items: visibleRows.map(mapDiscoveryRow),
      pageInfo: { nextCursor, hasNextPage },
      resultCount,
      catalogSnapshotAt: new Date(snapshotAt).toISOString(),
      detailFreshness: {
        newestAt: detailNewestAt,
        coverage:
          detailCount === 0
            ? "none"
            : resultCount !== null && detailCount >= resultCount
              ? "full"
              : "partial",
      },
      coverage:
        parsed.players !== undefined ||
        parsed.maxMinutes !== undefined ||
        parsed.complexity ||
        parsed.type ||
        parsed.category ||
        parsed.mechanic
          ? "hydrated-subset"
          : "full-title-index",
      detailHydration: {
        status: hydrationIds.length > 0 ? "scheduled" : "idle",
        candidateIds: hydrationIds,
      },
      requestId,
    };
    return thinJson(body, 200, requestId, {
      "cache-control": cursor
        ? "private, no-store"
        : "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    });
  } catch {
    return thinJson(
      {
        error: {
          code: "CATALOG_DISCOVERY_UNAVAILABLE",
          message: "Game discovery is temporarily unavailable.",
        },
        requestId,
      },
      503,
      requestId,
    );
  }
}

type ThinDiscoveryBody = {
  items: Array<Record<string, unknown>>;
  catalogSnapshotAt: string;
  detailFreshness: { coverage: string };
  requestId: string;
};

async function handleThinCatalogProjection(
  request: Request,
  env: FreeGatewayEnv,
  route: "browse" | "search",
  context?: ExecutionContext,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET") {
    return thinJson(
      { error: { code: "METHOD_NOT_ALLOWED" }, requestId },
      405,
      requestId,
    );
  }
  const publicUrl = new URL(request.url);
  const allowed = route === "search" ? new Set(["q"]) : new Set<string>();
  if ([...publicUrl.searchParams.keys()].some((key) => !allowed.has(key))) {
    return thinJson(
      { error: { code: "CATALOG_INPUT_INVALID" }, requestId },
      400,
      requestId,
    );
  }
  const query = publicUrl.searchParams.get("q")?.trim() ?? "";
  if (route === "search" && (query.length < 2 || query.length > 100)) {
    return thinJson(
      {
        error: {
          code: "CATALOG_INPUT_INVALID",
          message: "Query must contain 2–100 characters.",
        },
        requestId,
      },
      400,
      requestId,
    );
  }

  const discoveryUrl = new URL("/api/catalog/discover", publicUrl.origin);
  discoveryUrl.searchParams.set("limit", "48");
  discoveryUrl.searchParams.set(
    "sort",
    route === "search" ? "relevance" : "rating",
  );
  if (query) discoveryUrl.searchParams.set("q", query);
  const response = await handleThinCatalogDiscovery(
    new Request(discoveryUrl, { headers: request.headers }),
    env,
    context,
  );
  if (!response.ok) return response;
  const discovery = (await response.json()) as ThinDiscoveryBody;
  return thinJson(
    {
      data: {
        games: discovery.items,
        ...(route === "browse"
          ? { expanding: discovery.detailFreshness.coverage !== "full" }
          : {}),
      },
      cache: "indexed",
      fetchedAt: discovery.catalogSnapshotAt,
      requestId: discovery.requestId,
    },
    200,
    discovery.requestId,
    {
      "cache-control":
        "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
    },
  );
}

async function secretMatches(provided: string, expected: string | undefined) {
  if (!provided || !expected) return false;
  return constantEqual(await sha256(provided), await sha256(expected));
}

async function runBackgroundRefresh(
  env: FreeGatewayEnv,
  backendFetch: BackendFetch,
) {
  const publicUrl = new URL(env.PUBLIC_SITE_URL);
  const backendOrigin = parseDynamicOrigin(env.DYNAMIC_ORIGIN, publicUrl);
  if (!backendOrigin || !env.CRON_SECRET) {
    return jsonError(503, "BACKGROUND_UNAVAILABLE");
  }
  const headers = new Headers({
    authorization: `Bearer ${env.CRON_SECRET}`,
    "x-boardgametaste-edge-background": "1",
  });
  if (backendOrigin.hostname.endsWith(".vercel.app")) {
    if (!env.VERCEL_AUTOMATION_BYPASS_SECRET) {
      return jsonError(503, "VERCEL_BYPASS_UNAVAILABLE");
    }
    headers.set(
      "x-vercel-protection-bypass",
      env.VERCEL_AUTOMATION_BYPASS_SECRET,
    );
  }
  const response = await backendFetch(
    new Request(new URL("/api/cron/bgg-refresh", backendOrigin), {
      method: "GET",
      headers,
    }),
  );
  const responseHeaders = new Headers();
  responseHeaders.set("cache-control", "private, no-store");
  responseHeaders.set(
    "content-type",
    response.headers.get("content-type") ?? "application/json",
  );
  responseHeaders.set("x-boardgametaste-route", "background-orchestrator");
  return new Response(response.body, {
    status: response.status,
    headers: responseHeaders,
  });
}

async function handleBackgroundInvocation(
  request: Request,
  env: FreeGatewayEnv,
  backendFetch: BackendFetch,
) {
  if (request.method !== "POST") return jsonError(405, "METHOD_NOT_ALLOWED");
  const provided =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!(await secretMatches(provided, env.BACKGROUND_TRIGGER_SECRET))) {
    return jsonError(401, "BACKGROUND_UNAUTHORIZED");
  }
  return runBackgroundRefresh(env, backendFetch);
}

export function isDynamicGatewayPath(pathname: string) {
  return dynamicPathPatterns.some((pattern) => pattern.test(pathname));
}

function jsonError(status: number, code: string) {
  return Response.json(
    { error: code },
    {
      status,
      headers: {
        "cache-control": "private, no-store",
        "x-content-type-options": "nosniff",
      },
    },
  );
}

function rewriteVerifiedMutationOrigin(
  request: Request,
  publicOrigin: URL,
  backendOrigin: URL,
  headers: Headers,
) {
  if (!mutationMethods.has(request.method.toUpperCase())) return true;
  const origin = headers.get("origin");
  const fetchSite = headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site") {
    return false;
  }
  if (origin) {
    try {
      if (new URL(origin).origin !== publicOrigin.origin) return false;
    } catch {
      return false;
    }
  }
  headers.set("origin", backendOrigin.origin);
  headers.delete("sec-fetch-site");
  return true;
}

export function parseDynamicOrigin(value: string | undefined, requestUrl: URL) {
  if (!value) return null;
  try {
    const origin = new URL(value);
    const localHostnames = new Set(["127.0.0.1", "localhost", "::1"]);
    const localDevelopment =
      localHostnames.has(requestUrl.hostname) &&
      localHostnames.has(origin.hostname);
    if (origin.protocol !== "https:" && !localDevelopment) return null;
    if (origin.origin === requestUrl.origin) return null;
    return origin;
  } catch {
    return null;
  }
}

function stripBackendCookieDomain(cookie: string, backendHostname: string) {
  return cookie.replace(
    new RegExp(
      `;\\s*Domain=\\.?${backendHostname.replace(/\./g, "\\.")}`,
      "gi",
    ),
    "",
  );
}

function rewriteResponseHeaders(
  response: Response,
  backendOrigin: URL,
  publicOrigin: URL,
) {
  const headers = new Headers(response.headers);
  for (const name of hopByHopHeaders) headers.delete(name);

  const location = headers.get("location");
  if (location) {
    try {
      const target = new URL(location, backendOrigin);
      if (target.origin === backendOrigin.origin) {
        target.protocol = publicOrigin.protocol;
        target.host = publicOrigin.host;
        headers.set("location", target.toString());
      }
    } catch {
      // Preserve relative or malformed backend locations exactly as received.
    }
  }

  const getSetCookie = (
    response.headers as Headers & {
      getSetCookie?: () => string[];
    }
  ).getSetCookie;
  const cookies = getSetCookie
    ? getSetCookie.call(response.headers)
    : response.headers.get("set-cookie")
      ? [response.headers.get("set-cookie")!]
      : [];
  if (cookies.length > 0) {
    headers.delete("set-cookie");
    for (const cookie of cookies) {
      headers.append(
        "set-cookie",
        stripBackendCookieDomain(cookie, backendOrigin.hostname),
      );
    }
  }

  headers.set("x-boardgametaste-route", "dynamic-gateway");
  return headers;
}

export function createFreeGateway(backendFetch: BackendFetch = fetch) {
  return {
    async fetch(
      request: Request,
      env: FreeGatewayEnv,
      context?: ExecutionContext,
    ): Promise<Response> {
      const publicUrl = new URL(request.url);

      if (publicUrl.pathname === "/__edge/health") {
        return Response.json(
          {
            status: "ok",
            service: "boardgametaste-free-gateway",
            dynamicOriginConfigured: Boolean(
              parseDynamicOrigin(env.DYNAMIC_ORIGIN, publicUrl),
            ),
            vercelBypassConfigured: Boolean(
              env.VERCEL_AUTOMATION_BYPASS_SECRET,
            ),
          },
          { headers: { "cache-control": "no-store" } },
        );
      }

      if (
        publicUrl.pathname === "/api/health" &&
        publicUrl.searchParams.get("deep") !== "1"
      ) {
        const requestId =
          request.headers.get("x-request-id") ?? crypto.randomUUID();
        return Response.json(
          {
            service: "boardgametaste-free-gateway",
            timestamp: new Date().toISOString(),
            requestId,
            status: "ok",
          },
          {
            headers: {
              "cache-control": "no-store",
              "x-request-id": requestId,
              "x-boardgametaste-route": "thin-worker",
            },
          },
        );
      }

      if (publicUrl.pathname === "/api/catalog/discover") {
        return handleThinCatalogDiscovery(request, env, context);
      }

      if (publicUrl.pathname === "/api/catalog/browse") {
        return handleThinCatalogProjection(request, env, "browse", context);
      }

      if (publicUrl.pathname === "/api/catalog/search") {
        return handleThinCatalogProjection(request, env, "search", context);
      }

      if (publicUrl.pathname === "/__edge/background") {
        return handleBackgroundInvocation(request, env, backendFetch);
      }

      if (!isDynamicGatewayPath(publicUrl.pathname)) {
        return env.ASSETS.fetch(request);
      }

      const backendOrigin = parseDynamicOrigin(env.DYNAMIC_ORIGIN, publicUrl);
      if (!backendOrigin) return jsonError(503, "DYNAMIC_ORIGIN_UNAVAILABLE");
      const isVercelBackend = backendOrigin.hostname.endsWith(".vercel.app");
      if (isVercelBackend && !env.VERCEL_AUTOMATION_BYPASS_SECRET) {
        return jsonError(503, "VERCEL_BYPASS_UNAVAILABLE");
      }

      const backendUrl = new URL(
        `${publicUrl.pathname}${publicUrl.search}`,
        backendOrigin,
      );
      const forwardedHeaders = new Headers(request.headers);
      for (const name of hopByHopHeaders) forwardedHeaders.delete(name);
      forwardedHeaders.delete("x-vercel-protection-bypass");
      forwardedHeaders.delete("x-vercel-set-bypass-cookie");
      if (isVercelBackend && env.VERCEL_AUTOMATION_BYPASS_SECRET) {
        forwardedHeaders.set(
          "x-vercel-protection-bypass",
          env.VERCEL_AUTOMATION_BYPASS_SECRET,
        );
      }
      if (
        !rewriteVerifiedMutationOrigin(
          request,
          publicUrl,
          backendOrigin,
          forwardedHeaders,
        )
      ) {
        return jsonError(403, "CROSS_ORIGIN_MUTATION");
      }
      forwardedHeaders.set("x-forwarded-host", publicUrl.host);
      forwardedHeaders.set(
        "x-forwarded-proto",
        publicUrl.protocol.slice(0, -1),
      );
      forwardedHeaders.set("x-boardgametaste-edge-gateway", "1");

      let backendRequest: Request;
      try {
        backendRequest = new Request(backendUrl, request);
        backendRequest = new Request(backendRequest, {
          headers: forwardedHeaders,
          redirect: "manual",
        });
      } catch {
        return jsonError(400, "INVALID_DYNAMIC_REQUEST");
      }

      try {
        const response = await backendFetch(backendRequest);
        return new Response(response.body, {
          status: response.status,
          statusText: response.statusText,
          headers: rewriteResponseHeaders(response, backendOrigin, publicUrl),
        });
      } catch {
        return jsonError(502, "DYNAMIC_BACKEND_UNAVAILABLE");
      }
    },
    async scheduled(
      _controller: ScheduledController,
      env: FreeGatewayEnv,
      context: ExecutionContext,
    ) {
      context.waitUntil(
        runBackgroundRefresh(env, backendFetch).then(async (response) => {
          if (!response.ok) {
            throw new Error(`BACKGROUND_REFRESH_FAILED_${response.status}`);
          }
          await response.arrayBuffer();
        }),
      );
    },
  };
}

export default createFreeGateway();
