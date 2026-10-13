import { catalogText } from "./src/modules/catalog/catalog-text";
import {
  catalogCacheKey,
  readCatalogCache,
  writeCatalogCache,
} from "./src/edge/catalog-response-cache";
import { publicPageResponse } from "./src/edge/public-page";
import { catalogSitemap } from "./src/edge/sitemap";
import { catalogCoverResponse } from "./src/modules/catalog/cover-image";
import { isCatalogPlaceholderFetchedAt } from "./src/modules/catalog/catalog-placeholder";
import {
  isPermanentConfirmation,
  permanentRetryId,
  purgeAccount,
} from "./src/modules/account/purge";

const dynamicPathPatterns = [
  /^\/_next(?:\/|$)/,
  /^\/api(?:\/|$)/,
  /^\/__edge(?:\/|$)/,
];

type CatalogSort =
  | "relevance"
  | "rank"
  | "rating"
  | "rating-ranked"
  | "name"
  | "year"
  | "complexity";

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
  "rating-ranked",
  "name",
  "year",
  "complexity",
]);
const cursorTtlSeconds = 15 * 60;
const cursorDomain = "boardgame-taste:catalog-discovery:v2";
const bggThingEndpoint = "https://boardgamegeek.com/xmlapi2/thing";
const liveCoverBatchSize = 18;
const maxBggThingResponseBytes = 2 * 1024 * 1024;
const oauthConsentDomain = "boardgametaste-oauth-consent:v1";
const oauthConsentTtlMs = 15 * 60 * 1_000;
const oauthProviders = new Set(["google", "facebook", "x"]);
const termsVersion = "2026-07-30";
const privacyVersion = "2026-07-30";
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

function setSupabaseApiKeyHeaders(headers: Headers, apiKey: string) {
  headers.set("apikey", apiKey);
  if (apiKey.startsWith("sb_publishable_") || apiKey.startsWith("sb_secret_")) {
    headers.delete("authorization");
  } else {
    headers.set("authorization", `Bearer ${apiKey}`);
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
  setSupabaseApiKeyHeaders(headers, env.SUPABASE_SERVICE_ROLE_KEY);
  headers.set("accept", "application/json");
  if (init.body) headers.set("content-type", "application/json");
  return fetch(new URL(path, base), {
    ...init,
    headers,
    signal: init.signal ?? AbortSignal.timeout(20_000),
  });
}

async function consumeThinRateLimit(
  request: Request,
  env: FreeGatewayEnv,
  bucket: string,
  limit: number,
  windowMs = 60_000,
) {
  if (!env.RATE_LIMIT_SECRET) throw new Error("RATE_LIMIT_UNAVAILABLE");
  const clientKey =
    request.headers.get("cf-connecting-ip") ??
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ??
    "unknown";
  const keyHash = bytesToHex(await hmac(clientKey, env.RATE_LIMIT_SECRET));
  const now = Date.now();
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

function acceptedSameOriginMutation(request: Request) {
  const fetchSite = request.headers.get("sec-fetch-site");
  if (fetchSite && fetchSite !== "same-origin" && fetchSite !== "same-site") {
    return false;
  }
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).origin === new URL(request.url).origin;
  } catch {
    return false;
  }
}

async function issueOAuthConsentTicket(
  provider: string,
  secret: string,
  now = Date.now(),
) {
  const payload = {
    version: 1,
    provider,
    termsVersion,
    privacyVersion,
    acceptedAt: new Date(now).toISOString(),
    expiresAt: now + oauthConsentTtlMs,
    nonce: crypto.randomUUID(),
  };
  const encoded = bytesToBase64Url(
    new TextEncoder().encode(JSON.stringify(payload)),
  );
  const signature = bytesToBase64Url(
    await hmac(`${oauthConsentDomain}:${encoded}`, secret),
  );
  return `${encoded}.${signature}`;
}

async function verifyOAuthConsentTicket(
  ticket: unknown,
  provider: string,
  secret: string,
  now = Date.now(),
) {
  if (typeof ticket !== "string" || ticket.length > 2_000) return null;
  const [encoded, supplied, extra] = ticket.split(".");
  if (!encoded || !supplied || extra) return null;
  let suppliedBytes: Uint8Array;
  try {
    suppliedBytes = base64UrlToBytes(supplied);
  } catch {
    return null;
  }
  const expected = await hmac(`${oauthConsentDomain}:${encoded}`, secret);
  if (!constantEqual(expected, suppliedBytes)) return null;
  try {
    const payload = JSON.parse(
      new TextDecoder(undefined, { fatal: true, ignoreBOM: false }).decode(
        base64UrlToBytes(encoded),
      ),
    ) as Record<string, unknown>;
    if (
      payload.version !== 1 ||
      payload.provider !== provider ||
      payload.termsVersion !== termsVersion ||
      payload.privacyVersion !== privacyVersion ||
      typeof payload.acceptedAt !== "string" ||
      typeof payload.expiresAt !== "number" ||
      typeof payload.nonce !== "string" ||
      payload.expiresAt <= now ||
      payload.expiresAt > now + oauthConsentTtlMs
    ) {
      return null;
    }
    return payload;
  } catch {
    return null;
  }
}

function bearerToken(request: Request) {
  const header = request.headers.get("authorization") ?? "";
  const match = /^Bearer\s+([^\s]+)$/i.exec(header);
  return match?.[1] ?? null;
}

async function supabaseUserRequest(
  env: FreeGatewayEnv,
  token: string,
  path: string,
  init: RequestInit = {},
) {
  const base = supabaseBase(env);
  const apiKey = env.SUPABASE_PUBLISHABLE_KEY ?? env.SUPABASE_SERVICE_ROLE_KEY;
  if (!base || !apiKey) {
    throw new Error("SUPABASE_UNAVAILABLE");
  }
  const headers = new Headers(init.headers);
  headers.set("apikey", apiKey);
  headers.set("authorization", `Bearer ${token}`);
  headers.set("accept", "application/json");
  if (init.body) headers.set("content-type", "application/json");
  return fetch(new URL(path, base), { ...init, headers });
}

async function supabasePublicRequest(
  env: FreeGatewayEnv,
  path: string,
  init: RequestInit = {},
) {
  const base = supabaseBase(env);
  if (!base || !env.SUPABASE_PUBLISHABLE_KEY) {
    throw new Error("SUPABASE_UNAVAILABLE");
  }
  const headers = new Headers(init.headers);
  setSupabaseApiKeyHeaders(headers, env.SUPABASE_PUBLISHABLE_KEY);
  headers.set("accept", "application/json");
  if (init.body) headers.set("content-type", "application/json");
  return fetch(new URL(path, base), { ...init, headers });
}

async function authenticatedUser(request: Request, env: FreeGatewayEnv) {
  const token = bearerToken(request);
  if (!token) return null;
  const userResponse = await supabaseUserRequest(env, token, "/auth/v1/user");
  if (!userResponse.ok) return null;
  const user = (await userResponse.json()) as { id?: unknown };
  if (typeof user.id !== "string") return null;
  const assuranceResponse = await supabaseUserRequest(
    env,
    token,
    "/rest/v1/rpc/has_sufficient_aal",
    { method: "POST", body: "{}" },
  );
  if (!assuranceResponse.ok || (await assuranceResponse.json()) !== true) {
    return { userId: user.id, token, sufficientAal: false };
  }
  return { userId: user.id, token, sufficientAal: true };
}

async function handleOAuthConsent(request: Request, env: FreeGatewayEnv) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ ok: false, code: "METHOD_NOT_ALLOWED" }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson(
      { ok: false, code: "AUTH_ORIGIN_REJECTED" },
      403,
      requestId,
    );
  }
  let allowed = false;
  try {
    allowed = await consumeThinRateLimit(
      request,
      env,
      "oauth-consent",
      10,
      oauthConsentTtlMs,
    );
  } catch {
    return thinJson({ ok: false, code: "AUTH_UNAVAILABLE" }, 503, requestId);
  }
  if (!allowed) {
    return thinJson({ ok: false, code: "AUTH_RATE_LIMITED" }, 429, requestId, {
      "retry-after": "900",
    });
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (
    !body ||
    Object.keys(body).sort().join(",") !== "agreementsAccepted,provider" ||
    body.agreementsAccepted !== true ||
    typeof body.provider !== "string" ||
    !oauthProviders.has(body.provider) ||
    !env.RATE_LIMIT_SECRET
  ) {
    return thinJson({ ok: false, code: "AUTH_INPUT_INVALID" }, 400, requestId);
  }
  return thinJson(
    {
      ok: true,
      ticket: await issueOAuthConsentTicket(
        body.provider,
        env.RATE_LIMIT_SECRET,
      ),
      requestId,
    },
    200,
    requestId,
  );
}

async function deletePendingOAuthUser(env: FreeGatewayEnv, userId: string) {
  try {
    await supabaseRequest(env, `/auth/v1/admin/users/${userId}`, {
      method: "DELETE",
    });
  } catch {
    // The pending profile remains fail-closed and can be cleaned by maintenance.
  }
}

async function handleOAuthActivation(request: Request, env: FreeGatewayEnv) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ code: "METHOD_NOT_ALLOWED" }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson({ code: "AUTH_ORIGIN_REJECTED" }, 403, requestId);
  }
  let auth: Awaited<ReturnType<typeof authenticatedUser>>;
  try {
    auth = await authenticatedUser(request, env);
  } catch {
    return thinJson({ code: "AUTH_UNAVAILABLE" }, 503, requestId);
  }
  if (!auth) return thinJson({ code: "AUTH_REQUIRED" }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ code: "AUTH_MFA_REQUIRED" }, 401, requestId);
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (
    !body ||
    Object.keys(body).sort().join(",") !== "consent,intent,provider" ||
    typeof body.provider !== "string" ||
    !oauthProviders.has(body.provider) ||
    (body.intent !== "sign-in" && body.intent !== "sign-up") ||
    (body.consent !== null && typeof body.consent !== "string")
  ) {
    return thinJson({ code: "AUTH_INPUT_INVALID" }, 400, requestId);
  }

  const profileResponse = await supabaseRequest(
    env,
    `/rest/v1/profiles?select=account_status,onboarding_completed_at&user_id=eq.${encodeURIComponent(auth.userId)}&limit=1`,
  );
  if (!profileResponse.ok) {
    return thinJson({ code: "AUTH_UNAVAILABLE" }, 503, requestId);
  }
  const profiles = (await profileResponse.json()) as Array<{
    account_status?: unknown;
    onboarding_completed_at?: unknown;
  }>;
  const profile = profiles[0];
  if (!profile || typeof profile.account_status !== "string") {
    return thinJson({ code: "AUTH_PROFILE_MISSING" }, 409, requestId);
  }

  if (profile.account_status === "pending_consent") {
    const consent = env.RATE_LIMIT_SECRET
      ? await verifyOAuthConsentTicket(
          body.consent,
          body.provider,
          env.RATE_LIMIT_SECRET,
        )
      : null;
    if (body.intent !== "sign-up" || !consent) {
      await deletePendingOAuthUser(env, auth.userId);
      return thinJson({ code: "AUTH_CONSENT_REQUIRED" }, 403, requestId);
    }
    const activation = await supabaseRequest(
      env,
      "/rest/v1/rpc/activate_oauth_signup",
      {
        method: "POST",
        body: JSON.stringify({
          p_user_id: auth.userId,
          p_terms_version: termsVersion,
          p_privacy_version: privacyVersion,
        }),
      },
    );
    if (!activation.ok || (await activation.json()) !== true) {
      await deletePendingOAuthUser(env, auth.userId);
      return thinJson({ code: "AUTH_ACTIVATION_FAILED" }, 503, requestId);
    }
    profile.account_status = "active";
  }

  return thinJson(
    {
      profile: {
        accountStatus: profile.account_status,
        onboardingCompletedAt:
          typeof profile.onboarding_completed_at === "string"
            ? profile.onboarding_completed_at
            : null,
      },
      requestId,
    },
    200,
    requestId,
  );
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
    primaryName: catalogText(row.primary_name),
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

type LiveBggCover = {
  bggId: number;
  thumbnailUrl: string | null;
  imageUrl: string | null;
};

function trustedBggImageUrl(value: string | undefined) {
  if (!value) return null;
  const decoded = value
    .trim()
    .replaceAll("&amp;", "&")
    .replaceAll("&#38;", "&");
  try {
    const url = new URL(decoded);
    return url.protocol === "https:" &&
      url.hostname === "cf.geekdo-images.com" &&
      !url.username &&
      !url.password &&
      !url.port
      ? url.href
      : null;
  } catch {
    return null;
  }
}

function bggElementText(xml: string, tag: "thumbnail" | "image") {
  return new RegExp(`<${tag}>([^<]{1,2048})<\\/${tag}>`, "i").exec(xml)?.[1];
}

function parseLiveBggCovers(xml: string, requestedIds: Set<number>) {
  const covers = new Map<number, LiveBggCover>();
  for (const match of xml.matchAll(/<item\b([^>]*)>([\s\S]*?)<\/item>/gi)) {
    const id = Number(/\bid=["'](\d+)["']/i.exec(match[1])?.[1]);
    if (!Number.isInteger(id) || !requestedIds.has(id)) continue;
    const thumbnailUrl = trustedBggImageUrl(
      bggElementText(match[2], "thumbnail"),
    );
    const imageUrl = trustedBggImageUrl(bggElementText(match[2], "image"));
    if (thumbnailUrl || imageUrl) {
      covers.set(id, { bggId: id, thumbnailUrl, imageUrl });
    }
  }
  return covers;
}

async function fetchLiveBggCovers(env: FreeGatewayEnv, bggIds: number[]) {
  if (!env.BGG_APPLICATION_TOKEN || bggIds.length === 0) {
    return new Map<number, LiveBggCover>();
  }
  const requestedIds = new Set(bggIds.slice(0, liveCoverBatchSize));
  const url = new URL(bggThingEndpoint);
  url.searchParams.set("id", [...requestedIds].join(","));
  const response = await fetch(url, {
    headers: {
      accept: "application/xml, text/xml;q=0.9",
      authorization: `Bearer ${env.BGG_APPLICATION_TOKEN}`,
    },
    redirect: "manual",
    signal: AbortSignal.timeout(6_000),
  });
  const declaredSize = Number(response.headers.get("content-length") ?? 0);
  if (
    !response.ok ||
    (declaredSize > 0 && declaredSize > maxBggThingResponseBytes)
  ) {
    throw new Error("BGG_COVER_UNAVAILABLE");
  }
  const xml = await response.text();
  if (new TextEncoder().encode(xml).byteLength > maxBggThingResponseBytes) {
    throw new Error("BGG_COVER_UNAVAILABLE");
  }
  const covers = parseLiveBggCovers(xml, requestedIds);
  if (covers.size === 0) {
    console.warn("catalog.live_cover_fetch_empty", {
      status: response.status,
      contentType: response.headers.get("content-type"),
      bytes: xml.length,
    });
  }
  return covers;
}

async function persistLiveBggCovers(
  env: FreeGatewayEnv,
  covers: Map<number, LiveBggCover>,
  rows: DiscoveryRow[],
) {
  const placeholderAt = "1970-01-01T00:00:00.000Z";
  const coverRows = rows.flatMap((row) => {
    const cover = covers.get(Number(row.bgg_id));
    if (!cover) return [];
    return [
      {
        bgg_id: cover.bggId,
        game_type:
          row.game_type === "boardgameexpansion"
            ? "boardgameexpansion"
            : "boardgame",
        primary_name: catalogText(row.primary_name),
        thumbnail_url: cover.thumbnailUrl,
        image_url: cover.imageUrl,
        source_fetched_at: placeholderAt,
        fresh_until: placeholderAt,
        stale_until: placeholderAt,
      },
    ];
  });
  if (coverRows.length === 0) return;
  await supabaseRequest(env, restPath("games", { on_conflict: "bgg_id" }), {
    method: "POST",
    headers: { prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify(coverRows),
  }).catch(() => undefined);
  await Promise.allSettled(
    coverRows.map((cover) =>
      supabaseRequest(
        env,
        restPath("games", {
          bgg_id: `eq.${cover.bgg_id}`,
        }),
        {
          method: "PATCH",
          headers: { prefer: "return=minimal" },
          body: JSON.stringify({
            ...(cover.thumbnail_url
              ? { thumbnail_url: cover.thumbnail_url }
              : {}),
            ...(cover.image_url ? { image_url: cover.image_url } : {}),
          }),
        },
      ),
    ),
  );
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
    // Keep the existing per-client limiter on hits as well as misses.
    const cacheKey = await catalogCacheKey(
      request,
      parsed,
      `${env.SUPABASE_URL}:${env.CATALOG_DISCOVERY_CURSOR_SECRET}`,
    );
    const cached = await readCatalogCache(cacheKey);
    if (cached)
      return thinJson({ ...cached, requestId }, 200, requestId, {
        "x-catalog-cache": "HIT",
      });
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
    const liveCoverIds =
      !cursor && parsed.q.length >= 2
        ? visibleRows
            .filter((row) => !row.image_url && !row.thumbnail_url)
            .slice(0, liveCoverBatchSize)
            .map((row) => Number(row.bgg_id))
        : [];
    let covers = new Map<number, LiveBggCover>();
    if (env.BGG_APPLICATION_TOKEN && liveCoverIds.length > 0) {
      const allowed = await consumeThinRateLimit(
        request,
        env,
        "catalog-live-covers",
        20,
      ).catch(() => false);
      if (allowed) {
        try {
          covers = await fetchLiveBggCovers(env, liveCoverIds);
        } catch (error) {
          console.warn("catalog.live_cover_fetch_failed", {
            reason: error instanceof Error ? error.message : "UNKNOWN_ERROR",
          });
        }
      }
    }
    for (const row of visibleRows) {
      const cover = covers.get(Number(row.bgg_id));
      if (!cover) continue;
      row.thumbnail_url = cover.thumbnailUrl ?? row.thumbnail_url;
      row.image_url = cover.imageUrl ?? row.image_url;
    }
    const hydration = enqueueThinHydration(env, hydrationIds).catch(
      () => undefined,
    );
    const coverPersistence = persistLiveBggCovers(
      env,
      covers,
      visibleRows,
    ).catch(() => undefined);
    if (context) {
      context.waitUntil(hydration);
      context.waitUntil(coverPersistence);
    } else {
      await Promise.all([hydration, coverPersistence]);
    }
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
    // Pending hydration needs a fresh read so newly fetched details appear.
    if (cacheKey && hydrationIds.length === 0) {
      const write = writeCatalogCache(cacheKey, body);
      if (context) context.waitUntil(write);
      else await write;
    }
    return thinJson(body, 200, requestId, {
      "x-catalog-cache": cacheKey ? "MISS" : "BYPASS",
      "cache-control":
        cursor || parsed.q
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

  if (route === "browse") {
    try {
      if (!(await consumeThinRateLimit(request, env, "catalog-browse", 60))) {
        return thinJson({ error: { code: "RATE_LIMITED" } }, 429, requestId);
      }
      // Suggestions use the hydrated, rated base-game shelf. The full title
      // index may have no ranks or ratings and then sorts alphabetically.
      const response = await supabaseRequest(
        env,
        restPath("games", {
          select: cachedGameSelect,
          game_type: "eq.boardgame",
          bgg_rating: "gt.0",
          order:
            "bayes_rating.desc.nullslast,bgg_rating.desc.nullslast,bgg_id.asc",
          limit: "120",
        }),
      );
      if (!response.ok) throw new Error("CATALOG_UNAVAILABLE");
      const rows = (await response.json()) as CachedGameRow[];
      return thinJson(
        {
          data: { games: rows.map(cachedGame), expanding: false },
          cache: "indexed",
          requestId,
        },
        200,
        requestId,
        {
          "cache-control":
            "public, max-age=0, s-maxage=60, stale-while-revalidate=300",
        },
      );
    } catch {
      return thinJson(
        { error: { code: "CATALOG_UNAVAILABLE" } },
        503,
        requestId,
      );
    }
  }

  const discoveryUrl = new URL("/api/catalog/discover", publicUrl.origin);
  discoveryUrl.searchParams.set("limit", "48");
  discoveryUrl.searchParams.set("sort", "relevance");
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
      },
      cache: "indexed",
      fetchedAt: discovery.catalogSnapshotAt,
      requestId: discovery.requestId,
    },
    200,
    discovery.requestId,
    {
      "cache-control":
        response.headers.get("cache-control") ?? "private, no-store",
    },
  );
}

type CachedGameRow = {
  bgg_id: number;
  game_type: string;
  primary_name: string;
  year_published: number | null;
  thumbnail_url: string | null;
  description: string | null;
  image_url: string | null;
  min_players: number | null;
  max_players: number | null;
  min_playtime_minutes: number | null;
  max_playtime_minutes: number | null;
  min_age: number | null;
  bgg_rating: number | string | null;
  bayes_rating: number | string | null;
  complexity_weight: number | string | null;
  source_fetched_at: string;
  fresh_until: string;
  stale_until: string;
  game_names?: Array<{ name: string; name_type: string }>;
  game_taxonomies?: Array<{
    taxonomies:
      | { bgg_id: number; name: string; taxonomy_type: string }
      | Array<{ bgg_id: number; name: string; taxonomy_type: string }>
      | null;
  }>;
};

function restPath(table: string, params: Record<string, string>) {
  const query = new URLSearchParams(params);
  return `/rest/v1/${table}?${query.toString()}`;
}

function cachedGame(row: CachedGameRow) {
  const taxonomies = (row.game_taxonomies ?? []).flatMap((link) => {
    if (!link.taxonomies) return [];
    return Array.isArray(link.taxonomies) ? link.taxonomies : [link.taxonomies];
  });
  return {
    bggId: Number(row.bgg_id),
    type: row.game_type,
    primaryName: catalogText(row.primary_name),
    yearPublished: row.year_published,
    thumbnailUrl: row.thumbnail_url,
    bggUrl: `https://boardgamegeek.com/boardgame/${row.bgg_id}`,
    alternateNames: (row.game_names ?? [])
      .filter((name) => name.name_type === "alternate")
      .map((name) => name.name),
    description: row.description,
    imageUrl: row.image_url,
    minPlayers: row.min_players,
    maxPlayers: row.max_players,
    minPlaytimeMinutes: row.min_playtime_minutes,
    maxPlaytimeMinutes: row.max_playtime_minutes,
    minAge: row.min_age,
    bggRating: nullableNumber(row.bgg_rating),
    bayesRating: nullableNumber(row.bayes_rating),
    complexityWeight: nullableNumber(row.complexity_weight),
    categories: taxonomies
      .filter((item) => item.taxonomy_type === "category")
      .map((item) => ({ bggId: Number(item.bgg_id), name: item.name })),
    mechanics: taxonomies
      .filter((item) => item.taxonomy_type === "mechanic")
      .map((item) => ({ bggId: Number(item.bgg_id), name: item.name })),
  };
}

const cachedGameSelect =
  "bgg_id,game_type,primary_name,year_published,thumbnail_url,description,image_url,min_players,max_players,min_playtime_minutes,max_playtime_minutes,min_age,bgg_rating,bayes_rating,complexity_weight,source_fetched_at,fresh_until,stale_until,game_names(name,name_type),game_taxonomies(taxonomies(bgg_id,name,taxonomy_type))";

async function handleThinCatalogCover(
  request: Request,
  env: FreeGatewayEnv,
  id: string,
) {
  if (request.method !== "GET" || !/^\d{1,9}$/.test(id) || Number(id) < 1)
    return new Response(null, { status: 400 });
  try {
    if (!(await consumeThinRateLimit(request, env, "catalog-cover", 120)))
      return new Response(null, { status: 429 });
    const response = await supabaseRequest(
      env,
      restPath("games", {
        select: "thumbnail_url,image_url",
        bgg_id: `eq.${id}`,
        limit: "1",
      }),
    );
    if (!response.ok) return new Response(null, { status: 503 });
    const rows = (await response.json()) as Array<{
      thumbnail_url: string | null;
      image_url: string | null;
    }>;
    return catalogCoverResponse(rows[0]?.image_url ?? rows[0]?.thumbnail_url);
  } catch {
    return new Response(null, { status: 503 });
  }
}

async function enqueueCatalogHydration(env: FreeGatewayEnv, bggIds: number[]) {
  if (bggIds.length === 0) return;
  await supabaseRequest(env, "/rest/v1/rpc/enqueue_bgg_detail_hydration", {
    method: "POST",
    body: JSON.stringify({
      p_bgg_ids: bggIds,
      p_priority: 90,
      p_source: "detail_open",
    }),
  });
}

async function handleThinCatalogGame(
  request: Request,
  env: FreeGatewayEnv,
  context: ExecutionContext | undefined,
  rawId: string,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET" || !/^\d+$/.test(rawId) || Number(rawId) < 1) {
    return thinJson(
      {
        error: { code: "CATALOG_INPUT_INVALID", message: "Invalid game ID." },
        requestId,
      },
      request.method === "GET" ? 400 : 405,
      requestId,
    );
  }
  try {
    if (!(await consumeThinRateLimit(request, env, "catalog-game", 120))) {
      return thinJson(
        { error: { code: "RATE_LIMITED" }, requestId },
        429,
        requestId,
        { "retry-after": "60" },
      );
    }
    const gameResponse = await supabaseRequest(
      env,
      restPath("games", {
        select: cachedGameSelect,
        bgg_id: `eq.${rawId}`,
        limit: "1",
      }),
    );
    if (!gameResponse.ok) throw new Error("CATALOG_UNAVAILABLE");
    const rows = (await gameResponse.json()) as CachedGameRow[];
    const row = rows[0];
    if (row && !isCatalogPlaceholderFetchedAt(row.source_fetched_at)) {
      const now = Date.now();
      const cache =
        now <= Date.parse(row.fresh_until)
          ? "fresh"
          : now <= Date.parse(row.stale_until)
            ? "stale"
            : "expired";
      if (cache !== "fresh") {
        const pending = enqueueCatalogHydration(env, [Number(rawId)]).catch(
          () => undefined,
        );
        if (context) context.waitUntil(pending);
        else await pending;
      }
      return thinJson(
        {
          data: cachedGame(row),
          cache,
          fetchedAt: row.source_fetched_at,
          requestId,
        },
        200,
        requestId,
      );
    }

    const snapshotResponse = await supabaseRequest(
      env,
      restPath("bgg_catalog_snapshots", {
        select: "id",
        status: "eq.active",
        limit: "1",
      }),
    );
    if (!snapshotResponse.ok) throw new Error("CATALOG_UNAVAILABLE");
    const snapshots = (await snapshotResponse.json()) as Array<{ id: string }>;
    if (!snapshots[0]) {
      return thinJson(
        { error: { code: "CATALOG_NOT_FOUND" }, requestId },
        404,
        requestId,
      );
    }
    const indexResponse = await supabaseRequest(
      env,
      restPath("bgg_catalog_items", {
        select:
          "bgg_id,primary_name,game_rank,average_rating,source_fetched_at",
        snapshot_id: `eq.${snapshots[0].id}`,
        bgg_id: `eq.${rawId}`,
        limit: "1",
      }),
    );
    if (!indexResponse.ok) throw new Error("CATALOG_UNAVAILABLE");
    const indexed = (await indexResponse.json()) as Array<
      Record<string, unknown>
    >;
    if (!indexed[0]) {
      return thinJson(
        { error: { code: "CATALOG_NOT_FOUND" }, requestId },
        404,
        requestId,
      );
    }
    const pending = enqueueCatalogHydration(env, [Number(rawId)]).catch(
      () => undefined,
    );
    if (context) context.waitUntil(pending);
    else await pending;
    return thinJson(
      {
        status: "hydrating",
        data: {
          bggId: Number(indexed[0].bgg_id),
          primaryName: catalogText(String(indexed[0].primary_name)),
          gameRank: nullableNumber(indexed[0].game_rank),
          averageRating: nullableNumber(indexed[0].average_rating),
          sourceFetchedAt: String(indexed[0].source_fetched_at),
        },
        requestId,
      },
      202,
      requestId,
      { "retry-after": "2" },
    );
  } catch {
    return thinJson(
      { error: { code: "CATALOG_UNAVAILABLE" }, requestId },
      503,
      requestId,
    );
  }
}

async function handleThinCatalogHot(request: Request, env: FreeGatewayEnv) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  try {
    if (!(await consumeThinRateLimit(request, env, "catalog-hot", 30))) {
      return thinJson(
        { error: { code: "RATE_LIMITED" }, requestId },
        429,
        requestId,
        { "retry-after": "60" },
      );
    }
    const hotResponse = await supabaseRequest(
      env,
      restPath("bgg_hot_cache", {
        select: "response_payload,source_fetched_at,fresh_until,stale_until",
        game_type: "eq.boardgame",
        limit: "1",
      }),
    );
    if (!hotResponse.ok) throw new Error("CATALOG_UNAVAILABLE");
    const rows = (await hotResponse.json()) as Array<{
      response_payload?: { games?: Array<Record<string, unknown>> };
      source_fetched_at: string;
      fresh_until: string;
      stale_until: string;
    }>;
    const row = rows[0];
    if (!row?.response_payload?.games) throw new Error("CATALOG_UNAVAILABLE");
    const summaries = row.response_payload.games.slice(0, 50);
    const ids = summaries
      .map((item) => Number(item.bggId))
      .filter((id) => Number.isSafeInteger(id) && id > 0);
    const gameResponse = await supabaseRequest(
      env,
      restPath("games", {
        select: cachedGameSelect,
        bgg_id: `in.(${ids.join(",")})`,
      }),
    );
    const games = gameResponse.ok
      ? ((await gameResponse.json()) as CachedGameRow[])
      : [];
    const byId = new Map(games.map((game) => [Number(game.bgg_id), game]));
    const projected = summaries.map((summary) => {
      const detail = byId.get(Number(summary.bggId));
      return detail
        ? { ...cachedGame(detail), rank: Number(summary.rank) }
        : summary;
    });
    return thinJson(
      {
        data: { games: projected },
        cache: Date.now() <= Date.parse(row.fresh_until) ? "fresh" : "stale",
        fetchedAt: row.source_fetched_at,
        requestId,
      },
      200,
      requestId,
    );
  } catch {
    return thinJson(
      { error: { code: "CATALOG_UNAVAILABLE" }, requestId },
      503,
      requestId,
    );
  }
}

async function handleThinCatalogHydration(
  request: Request,
  env: FreeGatewayEnv,
  context: ExecutionContext | undefined,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson(
      { error: { code: "HYDRATION_ORIGIN_REJECTED" }, requestId },
      403,
      requestId,
    );
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (
    !body ||
    Object.keys(body).sort().join(",") !== "bggId,source" ||
    !Number.isSafeInteger(body.bggId) ||
    Number(body.bggId) < 1 ||
    body.source !== "library"
  ) {
    return thinJson(
      { error: { code: "CATALOG_INPUT_INVALID" }, requestId },
      400,
      requestId,
    );
  }
  try {
    if (!(await consumeThinRateLimit(request, env, "catalog-hydration", 30))) {
      return thinJson(
        { error: { code: "RATE_LIMITED" }, requestId },
        429,
        requestId,
        { "retry-after": "60" },
      );
    }
    const pending = enqueueCatalogHydration(env, [Number(body.bggId)]);
    if (context) context.waitUntil(pending);
    else await pending;
    return thinJson({ accepted: true, requestId }, 202, requestId);
  } catch {
    return thinJson(
      { error: { code: "HYDRATION_UNAVAILABLE" }, requestId },
      503,
      requestId,
    );
  }
}

async function handleThinCatalogPreferences(
  request: Request,
  env: FreeGatewayEnv,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth)
    return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const categories = body?.favoriteCategories;
  const mechanics = body?.favoriteMechanics;
  const valid = (value: unknown) =>
    Array.isArray(value) &&
    value.length <= 30 &&
    value.every(
      (item) =>
        typeof item === "string" &&
        item.trim().length > 0 &&
        item.trim().length <= 300,
    );
  if (
    !body ||
    Object.keys(body).sort().join(",") !==
      "favoriteCategories,favoriteMechanics" ||
    !valid(categories) ||
    !valid(mechanics)
  ) {
    return thinJson(
      { error: { code: "CATALOG_INPUT_INVALID" }, requestId },
      400,
      requestId,
    );
  }
  const selected = [
    ...(categories as string[]).map((name) => ({
      name: name.trim(),
      taxonomy_type: "category",
    })),
    ...(mechanics as string[]).map((name) => ({
      name: name.trim(),
      taxonomy_type: "mechanic",
    })),
  ];
  if (selected.length === 0) {
    return thinJson({ prepared: true, requestId }, 200, requestId);
  }
  const names = [...new Set(selected.map((item) => item.name))];
  const response = await supabaseRequest(
    env,
    restPath("taxonomies", {
      select: "name,taxonomy_type",
      name: `in.(${names.map((name) => JSON.stringify(name)).join(",")})`,
    }),
  ).catch(() => null);
  if (!response?.ok) {
    return thinJson(
      { error: { code: "CATALOG_PREFERENCES_UNAVAILABLE" }, requestId },
      503,
      requestId,
    );
  }
  const existing = (await response.json()) as Array<{
    name: string;
    taxonomy_type: string;
  }>;
  const missing = selected.some(
    (item) =>
      !existing.some(
        (candidate) =>
          candidate.name === item.name &&
          candidate.taxonomy_type === item.taxonomy_type,
      ),
  );
  return missing
    ? thinJson(
        { error: { code: "CATALOG_PREFERENCES_UNAVAILABLE" }, requestId },
        503,
        requestId,
      )
    : thinJson({ prepared: true, requestId }, 200, requestId);
}

type RecommendationSnapshotItem = {
  gameId: number;
  score: number;
  scoreComponents: Record<string, number>;
  reasonCodes: string[];
};

function validRecommendationSnapshotItem(
  value: unknown,
): value is RecommendationSnapshotItem {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const item = value as Record<string, unknown>;
  const components = item.scoreComponents;
  return (
    Object.keys(item).sort().join(",") ===
      "gameId,reasonCodes,score,scoreComponents" &&
    Number.isSafeInteger(item.gameId) &&
    Number(item.gameId) > 0 &&
    typeof item.score === "number" &&
    Number.isFinite(item.score) &&
    item.score >= 0 &&
    item.score <= 100 &&
    !!components &&
    typeof components === "object" &&
    !Array.isArray(components) &&
    Object.keys(components).length <= 50 &&
    Object.entries(components).every(
      ([key, component]) =>
        key.length <= 100 &&
        typeof component === "number" &&
        Number.isFinite(component),
    ) &&
    Array.isArray(item.reasonCodes) &&
    item.reasonCodes.length <= 5 &&
    item.reasonCodes.every(
      (reason) => typeof reason === "string" && reason.length <= 200,
    )
  );
}

async function recommendationFingerprint(items: RecommendationSnapshotItem[]) {
  const canonical = items.map((item) => ({
    gameId: item.gameId,
    score: item.score,
    scoreComponents: Object.fromEntries(
      Object.entries(item.scoreComponents).sort(([left], [right]) =>
        left.localeCompare(right),
      ),
    ),
    reasonCodes: item.reasonCodes,
  }));
  return bytesToHex(await sha256(JSON.stringify(canonical)));
}

async function handleThinRecommendationSnapshot(
  request: Request,
  env: FreeGatewayEnv,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth)
    return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }
  try {
    if (
      !(await consumeThinRateLimit(
        request,
        env,
        "recommendation-snapshot",
        30,
        3_600_000,
      ))
    ) {
      return thinJson(
        { error: { code: "RECOMMENDATION_RATE_LIMITED" } },
        429,
        requestId,
        { "retry-after": "3600" },
      );
    }
  } catch {
    return thinJson(
      { error: { code: "RECOMMENDATION_RATE_LIMIT_UNAVAILABLE" } },
      503,
      requestId,
    );
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const items = body?.items;
  if (
    !body ||
    Object.keys(body).join(",") !== "items" ||
    !Array.isArray(items) ||
    items.length > 50 ||
    !items.every(validRecommendationSnapshotItem)
  ) {
    return thinJson(
      { error: { code: "RECOMMENDATION_INPUT_INVALID" } },
      400,
      requestId,
    );
  }

  try {
    const typedItems = items as RecommendationSnapshotItem[];
    const bggIds = [...new Set(typedItems.map((item) => item.gameId))];
    const gamesResponse = bggIds.length
      ? await supabaseRequest(
          env,
          restPath("games", {
            select: "id,bgg_id",
            bgg_id: `in.(${bggIds.join(",")})`,
          }),
        )
      : Response.json([]);
    if (!gamesResponse.ok) throw new Error("GAME_LOOKUP_FAILED");
    const games = (await gamesResponse.json()) as Array<{
      id: string;
      bgg_id: number;
    }>;
    const gameIds = new Map(
      games.map((game) => [Number(game.bgg_id), game.id]),
    );
    const missing = bggIds.filter((bggId) => !gameIds.has(bggId));
    if (missing.length > 0) {
      const queued = await supabaseRequest(
        env,
        "/rest/v1/rpc/enqueue_bgg_detail_hydration",
        {
          method: "POST",
          body: JSON.stringify({
            p_bgg_ids: missing,
            p_source: "detail_open",
          }),
        },
      );
      if (!queued.ok) throw new Error("HYDRATION_QUEUE_FAILED");
    }
    const usable = typedItems.filter((item) => gameIds.has(item.gameId));
    const fingerprintValue = await recommendationFingerprint(usable);
    const recentResponse = await supabaseRequest(
      env,
      restPath("recommendation_runs", {
        select: "id",
        user_id: `eq.${auth.userId}`,
        algorithm_version: "eq.deterministic-v1",
        context: `cs.${JSON.stringify({ fingerprint: fingerprintValue })}`,
        created_at: `gte.${new Date(Date.now() - 15 * 60_000).toISOString()}`,
        order: "created_at.desc",
        limit: "1",
      }),
    );
    if (!recentResponse.ok) throw new Error("RECENT_LOOKUP_FAILED");
    const recent = (await recentResponse.json()) as Array<{ id: string }>;
    if (recent[0]) {
      return thinJson(
        { data: { runId: recent[0].id, reused: true } },
        200,
        requestId,
      );
    }

    const runResponse = await supabaseRequest(
      env,
      "/rest/v1/recommendation_runs?select=id",
      {
        method: "POST",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({
          user_id: auth.userId,
          algorithm_version: "deterministic-v1",
          context: {
            candidateCount: typedItems.length,
            fingerprint: fingerprintValue,
          },
        }),
      },
    );
    if (!runResponse.ok) throw new Error("RUN_INSERT_FAILED");
    const run = (await runResponse.json()) as Array<{ id: string }>;
    const runId = run[0]?.id;
    if (!runId) throw new Error("RUN_INSERT_FAILED");

    if (usable.length > 0) {
      const itemResponse = await supabaseRequest(
        env,
        "/rest/v1/recommendation_items",
        {
          method: "POST",
          headers: { prefer: "return=minimal" },
          body: JSON.stringify(
            usable.map((item, index) => ({
              run_id: runId,
              game_id: gameIds.get(item.gameId),
              rank: index + 1,
              score: item.score,
              score_components: item.scoreComponents,
              reason_codes: item.reasonCodes,
            })),
          ),
        },
      );
      if (!itemResponse.ok) {
        await supabaseRequest(
          env,
          restPath("recommendation_runs", { id: `eq.${runId}` }),
          { method: "DELETE" },
        );
        throw new Error("ITEM_INSERT_FAILED");
      }
    }
    await supabaseRequest(env, "/rest/v1/product_events", {
      method: "POST",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: auth.userId,
        event_name: "recommendation_impression",
        properties: { runId, count: usable.length },
      }),
    });
    return thinJson({ data: { runId } }, 201, requestId);
  } catch {
    return thinJson(
      { error: { code: "RECOMMENDATION_SAVE_FAILED" } },
      503,
      requestId,
    );
  }
}

const recommendationFeedbackValues = new Set([
  "not_interested",
  "save_for_later",
  "undo_not_interested",
]);

async function handleThinRecommendationFeedback(
  request: Request,
  env: FreeGatewayEnv,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth)
    return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }
  try {
    if (
      !(await consumeThinRateLimit(
        request,
        env,
        "recommendation-feedback",
        120,
        3_600_000,
      ))
    ) {
      return thinJson(
        { error: { code: "FEEDBACK_RATE_LIMITED" } },
        429,
        requestId,
        { "retry-after": "3600" },
      );
    }
  } catch {
    return thinJson(
      { error: { code: "FEEDBACK_RATE_LIMIT_UNAVAILABLE" } },
      503,
      requestId,
    );
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  if (
    !body ||
    Object.keys(body).sort().join(",") !== "feedback,gameId" ||
    !Number.isSafeInteger(body.gameId) ||
    Number(body.gameId) <= 0 ||
    typeof body.feedback !== "string" ||
    !recommendationFeedbackValues.has(body.feedback)
  ) {
    return thinJson(
      { error: { code: "FEEDBACK_INPUT_INVALID" } },
      400,
      requestId,
    );
  }

  try {
    const gameResponse = await supabaseRequest(
      env,
      restPath("games", {
        select: "id",
        bgg_id: `eq.${Number(body.gameId)}`,
        limit: "1",
      }),
    );
    if (!gameResponse.ok) throw new Error("GAME_LOOKUP_FAILED");
    const games = (await gameResponse.json()) as Array<{ id: string }>;
    const gameId = games[0]?.id;
    if (gameId) {
      const itemResponse = await supabaseRequest(
        env,
        restPath("recommendation_items", {
          select: "id,recommendation_runs!inner(user_id,created_at)",
          game_id: `eq.${gameId}`,
          "recommendation_runs.user_id": `eq.${auth.userId}`,
          order: "recommendation_runs(created_at).desc",
          limit: "1",
        }),
      );
      if (!itemResponse.ok) throw new Error("ITEM_LOOKUP_FAILED");
      const recommendationItems = (await itemResponse.json()) as Array<{
        id: string;
      }>;
      if (recommendationItems[0]) {
        const feedbackResponse = await supabaseRequest(
          env,
          "/rest/v1/recommendation_feedback",
          {
            method: "POST",
            headers: { prefer: "return=minimal" },
            body: JSON.stringify({
              user_id: auth.userId,
              recommendation_item_id: recommendationItems[0].id,
              feedback: body.feedback,
            }),
          },
        );
        if (!feedbackResponse.ok) throw new Error("FEEDBACK_INSERT_FAILED");
      }
    }
    await supabaseRequest(env, "/rest/v1/product_events", {
      method: "POST",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: auth.userId,
        event_name: "recommendation_feedback",
        properties: { gameId: body.gameId, feedback: body.feedback },
      }),
    });
    return thinJson({ ok: true }, 200, requestId);
  } catch {
    return thinJson(
      { error: { code: "FEEDBACK_SAVE_FAILED" } },
      503,
      requestId,
    );
  }
}

async function handleThinAccountDeletion(
  request: Request,
  env: FreeGatewayEnv,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (!new Set(["GET", "POST", "DELETE"]).has(request.method)) {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (request.method !== "GET" && !acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth)
    return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }

  if (request.method === "GET") {
    const status = await supabaseUserRequest(
      env,
      auth.token,
      "/rest/v1/rpc/get_own_account_status",
      { method: "POST", body: "{}" },
    ).catch(() => null);
    if (!status?.ok) {
      return thinJson(
        { error: { code: "ACCOUNT_STATUS_UNAVAILABLE" } },
        503,
        requestId,
      );
    }
    return thinJson(await status.json(), 200, requestId);
  }

  if (request.method === "POST") {
    const restored = await supabaseUserRequest(
      env,
      auth.token,
      "/rest/v1/rpc/cancel_account_deletion",
      { method: "POST", body: "{}" },
    ).catch(() => null);
    if (!restored?.ok) {
      const failure = (await restored?.json().catch(() => null)) as {
        code?: string;
      } | null;
      const noLongerCancelable = failure?.code === "55000";
      return thinJson(
        {
          error: {
            code: noLongerCancelable
              ? "DELETE_CANCELLATION_CLOSED"
              : "DELETE_CANCELLATION_FAILED",
          },
        },
        noLongerCancelable ? 409 : 503,
        requestId,
      );
    }
    return thinJson(
      { ok: true, recovery: await restored.json(), requestId },
      200,
      requestId,
    );
  }

  const body: unknown = await request.json().catch(() => null);
  const retryId = permanentRetryId(body);
  if (!retryId && !isPermanentConfirmation(body, auth.userId)) {
    return thinJson(
      { error: { code: "PERMANENT_CONFIRMATION_REQUIRED" } },
      400,
      requestId,
    );
  }
  const deletion = await supabaseUserRequest(
    env,
    auth.token,
    retryId
      ? "/rest/v1/rpc/retry_permanent_account_deletion"
      : "/rest/v1/rpc/request_permanent_account_deletion",
    {
      method: "POST",
      body: JSON.stringify(
        retryId ? { p_request_id: retryId } : { p_confirmation: "DELETE" },
      ),
    },
  ).catch(() => null);
  if (!deletion?.ok) {
    return thinJson({ error: { code: "DELETE_FAILED" } }, 503, requestId);
  }
  try {
    await purgeAccount(
      (path, init) => supabaseRequest(env, path, init),
      auth.userId,
    );
    return thinJson({ ok: true, status: "deleted" }, 200, requestId);
  } catch {
    return thinJson({ ok: false, status: "pending" }, 202, requestId);
  }
}

const productEventNames = new Set([
  "onboarding_completed",
  "search_completed",
  "game_detail_viewed",
  "library_status_changed",
  "play_logged",
  "recommendation_impression",
  "recommendation_feedback",
  "profile_shared",
]);

async function handleThinProductEvent(request: Request, env: FreeGatewayEnv) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth)
    return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const properties = body?.properties;
  const validProperties =
    properties &&
    typeof properties === "object" &&
    !Array.isArray(properties) &&
    Object.entries(properties).every(
      ([key, value]) =>
        key.length <= 80 &&
        (value === null ||
          typeof value === "boolean" ||
          (typeof value === "number" && Number.isFinite(value)) ||
          (typeof value === "string" && value.length <= 500)),
    );
  if (
    !body ||
    Object.keys(body).sort().join(",") !== "eventName,properties" ||
    typeof body.eventName !== "string" ||
    !productEventNames.has(body.eventName) ||
    !validProperties
  ) {
    return thinJson({ error: { code: "EVENT_INPUT_INVALID" } }, 400, requestId);
  }
  try {
    if (
      !(await consumeThinRateLimit(
        request,
        env,
        "product-event",
        300,
        3_600_000,
      ))
    ) {
      return thinJson(
        { error: { code: "EVENT_RATE_LIMITED" } },
        429,
        requestId,
        { "retry-after": "3600" },
      );
    }
    const insert = await supabaseRequest(env, "/rest/v1/product_events", {
      method: "POST",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({
        user_id: auth.userId,
        event_name: body.eventName,
        properties,
      }),
    });
    return insert.ok
      ? new Response(null, {
          status: 204,
          headers: {
            "cache-control": "no-store",
            "x-request-id": requestId,
            "x-boardgametaste-route": "thin-worker",
          },
        })
      : thinJson({ error: { code: "EVENT_SAVE_FAILED" } }, 503, requestId);
  } catch {
    return thinJson(
      { error: { code: "EVENT_RATE_LIMIT_UNAVAILABLE" } },
      503,
      requestId,
    );
  }
}

async function loadProfileTarget(env: FreeGatewayEnv, username: string) {
  const response = await supabaseRequest(
    env,
    restPath("profiles", {
      select: "user_id,username,display_name",
      username: `eq.${username.toLowerCase()}`,
      account_status: "eq.active",
      limit: "1",
    }),
  );
  if (!response.ok) throw new Error("PROFILE_UNAVAILABLE");
  return (
    (await response.json()) as Array<{
      user_id: string;
      username: string;
      display_name: string;
    }>
  )[0];
}

function mapPublicProfileProjection(input: unknown) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const profile = input as Record<string, unknown>;
  if (
    typeof profile.username !== "string" ||
    typeof profile.displayName !== "string" ||
    typeof profile.bio !== "string" ||
    (profile.visibility !== "public" &&
      profile.visibility !== "unlisted" &&
      profile.visibility !== "private") ||
    !Array.isArray(profile.games) ||
    !Array.isArray(profile.recentPlays)
  ) {
    return null;
  }
  const preferences =
    profile.preferences &&
    typeof profile.preferences === "object" &&
    !Array.isArray(profile.preferences)
      ? (profile.preferences as Record<string, unknown>)
      : null;
  const games = profile.games.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const game = item as Record<string, unknown>;
    const bggId = Number(game.bggId);
    if (
      !Number.isSafeInteger(bggId) ||
      bggId <= 0 ||
      typeof game.name !== "string" ||
      typeof game.pinned !== "boolean"
    ) {
      return [];
    }
    return [
      {
        bggId,
        title: catalogText(game.name),
        year:
          game.yearPublished === null
            ? null
            : Number.isSafeInteger(Number(game.yearPublished))
              ? Number(game.yearPublished)
              : null,
        thumbnailUrl:
          typeof game.thumbnailUrl === "string" ? game.thumbnailUrl : null,
        pinned: game.pinned,
        statuses: Array.isArray(game.statuses)
          ? game.statuses.filter(
              (status) => status === "favorite" || status === "owned",
            )
          : [],
      },
    ];
  });
  const recentPlays = profile.recentPlays.flatMap((item) => {
    if (!item || typeof item !== "object" || Array.isArray(item)) return [];
    const play = item as Record<string, unknown>;
    if (
      typeof play.id !== "string" ||
      !Number.isSafeInteger(Number(play.bggId)) ||
      typeof play.gameName !== "string" ||
      typeof play.playedOn !== "string"
    ) {
      return [];
    }
    return [
      {
        id: play.id,
        gameId: Number(play.bggId),
        gameTitle: play.gameName,
        playedOn: play.playedOn,
      },
    ];
  });
  const numericPair = (minimum: unknown, maximum: unknown) =>
    Number.isFinite(Number(minimum)) && Number.isFinite(Number(maximum))
      ? ([Number(minimum), Number(maximum)] as [number, number])
      : undefined;
  const allowedPlayStyles = new Set([
    "casual",
    "competitive",
    "cooperative",
    "strategic",
    "social",
    "solo",
    "thematic",
    "party",
  ]);
  const playStyles = Array.isArray(profile.playStyles)
    ? [
        ...new Set(
          profile.playStyles.filter(
            (style): style is string =>
              typeof style === "string" && allowedPlayStyles.has(style),
          ),
        ),
      ].slice(0, 3)
    : [];
  const publicStats =
    profile.publicStats &&
    typeof profile.publicStats === "object" &&
    !Array.isArray(profile.publicStats)
      ? (profile.publicStats as Record<string, unknown>)
      : null;
  const favoriteMechanics = Array.isArray(preferences?.favoriteMechanics)
    ? preferences.favoriteMechanics.filter(
        (value): value is string => typeof value === "string",
      )
    : [];
  const favoriteCategories = Array.isArray(preferences?.favoriteCategories)
    ? preferences.favoriteCategories.filter(
        (value): value is string => typeof value === "string",
      )
    : [];
  return {
    profile: {
      username: profile.username,
      displayName: profile.displayName,
      bio: profile.bio,
      visibility: profile.visibility,
      ...(playStyles.length > 0 ? { playStyles } : {}),
      ...(preferences
        ? {
            preferredPlayers: numericPair(
              preferences.minPlayers,
              preferences.maxPlayers,
            ),
            preferredDuration: numericPair(
              preferences.minDurationMinutes,
              preferences.maxDurationMinutes,
            ),
          }
        : {}),
      favoriteMechanics,
      favoriteCategories,
      ...(publicStats
        ? {
            publicStats: {
              totalSessions: Number(publicStats.totalSessions) || 0,
              uniqueGames: Number(publicStats.uniqueGames) || 0,
              totalDurationMinutes:
                Number(publicStats.totalDurationMinutes) || 0,
              durationRecordedSessions:
                Number(publicStats.durationRecordedSessions) || 0,
            },
          }
        : {}),
      games,
      recentPlays,
    },
    avatarPath:
      typeof profile.avatarPath === "string" ? profile.avatarPath : null,
  };
}

async function handleThinPublicProfile(
  request: Request,
  env: FreeGatewayEnv,
  encodedUsername: string,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  let username = "";
  try {
    username = decodeURIComponent(encodedUsername).trim().toLowerCase();
  } catch {
    // Invalid encodings are handled as missing profiles.
  }
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username)) {
    return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
  }
  try {
    const auth = await authenticatedUser(request, env).catch(() => null);
    const response = auth?.sufficientAal
      ? await supabaseUserRequest(
          env,
          auth.token,
          "/rest/v1/rpc/get_public_profile_v6",
          { method: "POST", body: JSON.stringify({ p_username: username }) },
        )
      : await supabasePublicRequest(env, "/rest/v1/rpc/get_public_profile_v6", {
          method: "POST",
          body: JSON.stringify({ p_username: username }),
        });
    if (!response.ok) throw new Error("PROFILE_UNAVAILABLE");
    const mapped = mapPublicProfileProjection(await response.json());
    if (!mapped) {
      return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
    }
    const avatarUrl = mapped.avatarPath
      ? await signedAvatarUrl(env, mapped.avatarPath).catch(() => null)
      : null;
    return thinJson(
      {
        data: {
          ...mapped.profile,
          ...(avatarUrl ? { avatarUrl } : {}),
        },
      },
      200,
      requestId,
    );
  } catch {
    return thinJson({ error: { code: "PROFILE_UNAVAILABLE" } }, 503, requestId);
  }
}

async function handleThinBlocks(request: Request, env: FreeGatewayEnv) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth)
    return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }
  const blocksResponse = await supabaseRequest(
    env,
    restPath("profile_blocks", {
      select: "blocked_user_id",
      blocker_user_id: `eq.${auth.userId}`,
    }),
  ).catch(() => null);
  if (!blocksResponse?.ok) {
    return thinJson({ error: { code: "BLOCKS_UNAVAILABLE" } }, 503, requestId);
  }
  const ids = (
    (await blocksResponse.json()) as Array<{ blocked_user_id: string }>
  ).map((item) => item.blocked_user_id);
  if (ids.length === 0) return thinJson({ data: [] }, 200, requestId);
  const profilesResponse = await supabaseRequest(
    env,
    restPath("profiles", {
      select: "username,display_name",
      user_id: `in.(${ids.join(",")})`,
    }),
  ).catch(() => null);
  if (!profilesResponse?.ok) {
    return thinJson({ error: { code: "BLOCKS_UNAVAILABLE" } }, 503, requestId);
  }
  const profiles = (await profilesResponse.json()) as Array<{
    username: string;
    display_name: string;
  }>;
  return thinJson(
    {
      data: profiles.map((profile) => ({
        username: profile.username,
        displayName: profile.display_name,
      })),
    },
    200,
    requestId,
  );
}

async function handleThinProfileBlock(
  request: Request,
  env: FreeGatewayEnv,
  encodedUsername: string,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  let username: string;
  try {
    username = decodeURIComponent(encodedUsername).trim().toLowerCase();
  } catch {
    return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
  }
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username)) {
    return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
  }
  if (
    request.method !== "GET" &&
    request.method !== "POST" &&
    request.method !== "DELETE"
  ) {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (request.method !== "GET" && !acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth) {
    return request.method === "GET"
      ? thinJson({ authenticated: false, blocked: false }, 200, requestId)
      : thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  }
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }
  const target = await loadProfileTarget(env, username).catch(() => null);
  if (!target || target.user_id === auth.userId) {
    return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
  }
  const filter = restPath("profile_blocks", {
    blocker_user_id: `eq.${auth.userId}`,
    blocked_user_id: `eq.${target.user_id}`,
    ...(request.method === "GET" ? { select: "blocked_user_id" } : {}),
  });
  if (request.method === "GET") {
    const result = await supabaseRequest(env, filter);
    const rows = result.ok ? ((await result.json()) as unknown[]) : [];
    return result.ok
      ? thinJson(
          { authenticated: true, blocked: rows.length > 0 },
          200,
          requestId,
        )
      : thinJson({ error: { code: "BLOCKS_UNAVAILABLE" } }, 503, requestId);
  }
  const result =
    request.method === "POST"
      ? await supabaseRequest(env, "/rest/v1/profile_blocks", {
          method: "POST",
          headers: {
            prefer: "resolution=merge-duplicates,return=minimal",
          },
          body: JSON.stringify({
            blocker_user_id: auth.userId,
            blocked_user_id: target.user_id,
          }),
        })
      : await supabaseRequest(env, filter, { method: "DELETE" });
  return result.ok
    ? thinJson({ blocked: request.method === "POST" }, 200, requestId)
    : thinJson({ error: { code: "BLOCK_UPDATE_FAILED" } }, 503, requestId);
}

const reportReasons = new Set([
  "harassment",
  "explicit",
  "impersonation",
  "personal_info",
  "spam",
  "copyright",
  "other",
]);

function reportReference() {
  const date = new Date().toISOString().slice(0, 10).replaceAll("-", "");
  const random = crypto.getRandomValues(new Uint32Array(1))[0] / 2 ** 32;
  const suffix = Math.floor(random * 36 ** 5)
    .toString(36)
    .padStart(5, "0")
    .toUpperCase();
  return `MM-${date}-${suffix}`;
}

async function handleThinReport(request: Request, env: FreeGatewayEnv) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "POST") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (!acceptedSameOriginMutation(request)) {
    return thinJson(
      { error: { code: "REPORT_ORIGIN_REJECTED" }, requestId },
      403,
      requestId,
    );
  }
  try {
    if (
      !(await consumeThinRateLimit(
        request,
        env,
        "profile-report",
        5,
        3_600_000,
      ))
    ) {
      return thinJson(
        { error: { code: "REPORT_RATE_LIMITED" }, requestId },
        429,
        requestId,
        { "retry-after": "3600" },
      );
    }
  } catch {
    return thinJson(
      { error: { code: "REPORT_UNAVAILABLE" }, requestId },
      503,
      requestId,
    );
  }
  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const username =
    typeof body?.username === "string"
      ? body.username.trim().toLowerCase()
      : "";
  const details = typeof body?.details === "string" ? body.details.trim() : "";
  if (
    !body ||
    Object.keys(body).sort().join(",") !== "details,reason,username" ||
    !/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username) ||
    typeof body.reason !== "string" ||
    !reportReasons.has(body.reason) ||
    details.length > 2_000
  ) {
    return thinJson(
      { error: { code: "REPORT_INPUT_INVALID" }, requestId },
      400,
      requestId,
    );
  }
  const targetResponse = await supabaseRequest(
    env,
    restPath("profiles", {
      select: "user_id,username,display_name,bio,profile_visibility",
      username: `eq.${username}`,
      account_status: "eq.active",
      profile_visibility: "in.(public,unlisted)",
      limit: "1",
    }),
  ).catch(() => null);
  if (!targetResponse?.ok) {
    return thinJson({ error: { code: "REPORT_UNAVAILABLE" } }, 503, requestId);
  }
  const target = (
    (await targetResponse.json()) as Array<Record<string, unknown>>
  )[0];
  if (!target) {
    return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
  }
  const optionalAuth = await authenticatedUser(request, env).catch(() => null);
  if (optionalAuth?.userId === target.user_id) {
    return thinJson({ error: { code: "REPORT_SELF_NOT_ALLOWED", message: "You cannot report your own profile." } }, 400, requestId);
  }
  let reference = "";
  let persisted = false;
  for (let attempt = 0; attempt < 3 && !persisted; attempt += 1) {
    reference = reportReference();
    const insert = await supabaseRequest(env, "/rest/v1/profile_reports", {
      method: "POST",
      headers: { prefer: "return=minimal" },
      body: JSON.stringify({
        public_reference: reference,
        reporter_user_id: optionalAuth?.sufficientAal
          ? optionalAuth.userId
          : null,
        reported_user_id: target.user_id,
        reason: body.reason,
        details: details || null,
        content_snapshot: {
          username: target.username,
          displayName: target.display_name,
          bio: target.bio,
          visibility: target.profile_visibility,
        },
      }),
    });
    persisted = insert.ok;
    if (!insert.ok && insert.status !== 409) break;
  }
  return persisted
    ? thinJson({ reference, requestId }, 201, requestId)
    : thinJson({ error: { code: "REPORT_UNAVAILABLE" } }, 503, requestId);
}

const moderationActions = new Set([
  "dismiss",
  "hide_profile",
  "remove_content",
  "suspend_account",
]);
const moderationContentFields = new Set([
  "bio",
  "avatar",
  "area",
  "contact_links",
]);

async function moderatorAuth(request: Request, env: FreeGatewayEnv) {
  const auth = await authenticatedUser(request, env);
  if (!auth?.sufficientAal) return null;
  const response = await supabaseUserRequest(
    env,
    auth.token,
    "/rest/v1/rpc/is_moderator",
    { method: "POST", body: "{}" },
  );
  return response.ok && (await response.json()) === true ? auth : null;
}

async function handleThinModerationReports(
  request: Request,
  env: FreeGatewayEnv,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET" && request.method !== "PATCH") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (request.method === "PATCH" && !acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await moderatorAuth(request, env).catch(() => null);
  if (!auth) {
    return thinJson({ error: { code: "MODERATOR_REQUIRED" } }, 403, requestId);
  }

  if (request.method === "GET") {
    const response = await supabaseUserRequest(
      env,
      auth.token,
      restPath("profile_reports", {
        select:
          "id,public_reference,reason,details,content_snapshot,status,created_at",
        status: "eq.open",
        order: "created_at.asc",
        limit: "100",
      }),
    ).catch(() => null);
    if (!response?.ok) {
      return thinJson(
        { error: { code: "MODERATION_QUEUE_UNAVAILABLE" } },
        503,
        requestId,
      );
    }
    const reports = (await response.json()) as Array<{
      id: string;
      public_reference: string;
      reason: string;
      details: string | null;
      content_snapshot: unknown;
      status: string;
      created_at: string;
    }>;
    return thinJson(
      {
        data: reports.map((report) => ({
          id: report.id,
          reference: report.public_reference,
          reason: report.reason,
          details: report.details,
          snapshot: report.content_snapshot,
          status: report.status,
          createdAt: report.created_at,
        })),
      },
      200,
      requestId,
    );
  }

  const body = (await request.json().catch(() => null)) as Record<
    string,
    unknown
  > | null;
  const contentField = body?.contentField;
  const action = body?.action;
  const reason = typeof body?.reason === "string" ? body.reason.trim() : "";
  const validKeys = body
    ? Object.keys(body).every((key) =>
        ["id", "action", "reason", "contentField"].includes(key),
      )
    : false;
  if (
    !body ||
    !validKeys ||
    typeof body.id !== "string" ||
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(
      body.id,
    ) ||
    typeof action !== "string" ||
    !moderationActions.has(action) ||
    reason.length < 3 ||
    reason.length > 2_000 ||
    (action === "remove_content"
      ? typeof contentField !== "string" ||
        !moderationContentFields.has(contentField)
      : contentField !== undefined)
  ) {
    return thinJson(
      { error: { code: "MODERATION_INPUT_INVALID" } },
      400,
      requestId,
    );
  }
  const response = await supabaseUserRequest(
    env,
    auth.token,
    "/rest/v1/rpc/moderate_profile_report",
    {
      method: "POST",
      body: JSON.stringify({
        p_action: action,
        p_content_field: contentField ?? null,
        p_report_id: body.id,
        p_reason: reason,
      }),
    },
  ).catch(() => null);
  if (!response?.ok) {
    return thinJson(
      { error: { code: "MODERATION_UPDATE_FAILED" } },
      409,
      requestId,
    );
  }
  const result = (await response.json()) as Record<string, unknown> | null;
  const removedAvatarPath = result?.removedAvatarPath;
  if (typeof removedAvatarPath === "string" && removedAvatarPath) {
    await supabaseStorageRequest(
      env,
      `/storage/v1/object/avatars/${storageObjectPath(removedAvatarPath)}`,
      { method: "DELETE" },
    ).catch(() => undefined);
  }
  return thinJson(
    {
      data: result
        ? Object.fromEntries(
            Object.entries(result).filter(
              ([key]) => key !== "removedAvatarPath",
            ),
          )
        : null,
    },
    200,
    requestId,
  );
}

function canonicalProfileUrl(siteUrl: string, username: string) {
  return new URL(`/en/u/${username}`, siteUrl)
    .toString()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
}

async function socialProjection(env: FreeGatewayEnv, username: string) {
  const owner = await supabaseRequest(
    env,
    restPath("profiles", {
      select: "user_id",
      username: `eq.${username}`,
      account_status: "eq.active",
      profile_visibility: "in.(public,unlisted)",
      limit: "1",
    }),
  );
  if (!owner.ok) throw new Error("PROFILE_UNAVAILABLE");
  const owners = (await owner.json()) as Array<{ user_id: string }>;
  const userId = owners[0]?.user_id;
  if (!userId) return null;
  const response = await supabaseRequest(
    env,
    "/rest/v1/rpc/get_profile_social_projection",
    {
      method: "POST",
      body: JSON.stringify({ p_user_id: userId }),
    },
  );
  if (!response.ok) throw new Error("PROFILE_UNAVAILABLE");
  const envelope = (await response.json()) as {
    userId?: unknown;
    profile?: unknown;
  } | null;
  if (!envelope || envelope.userId !== userId) return null;
  const mapped = mapPublicProfileProjection(envelope.profile);
  if (!mapped || mapped.profile.username.toLowerCase() !== username)
    return null;
  const profile = {
    ...mapped.profile,
    games: mapped.profile.games.map((game) => ({
      bggId: game.bggId,
      title: game.title,
      year: game.year,
      pinned: game.pinned,
    })),
  };
  const projectionHash = bytesToHex(
    await sha256(
      JSON.stringify({
        version: 1,
        canonicalProfile: canonicalProfileUrl(env.PUBLIC_SITE_URL, username),
        profile,
      }),
    ),
  );
  return { userId, projectionHash };
}

async function ensureSocialArtifact(
  env: FreeGatewayEnv,
  userId: string,
  reason: string,
) {
  const response = await supabaseRequest(
    env,
    "/rest/v1/rpc/ensure_profile_social_artifact_job",
    {
      method: "POST",
      body: JSON.stringify({ p_user_id: userId, p_reason: reason }),
    },
  );
  if (!response.ok) throw new Error("PROFILE_CARD_UNAVAILABLE");
  return response.json();
}

async function handleThinProfileShareCard(
  request: Request,
  env: FreeGatewayEnv,
  encodedUsername: string,
) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (request.method !== "GET" && request.method !== "POST") {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  let username = "";
  try {
    username = decodeURIComponent(encodedUsername).trim().toLowerCase();
  } catch {
    // Invalid encodings are handled as missing profiles.
  }
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username)) {
    return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
  }
  if (request.method === "POST" && !acceptedSameOriginMutation(request)) {
    return thinJson(
      { error: { code: "PROFILE_CARD_ORIGIN_REJECTED" } },
      403,
      requestId,
    );
  }
  try {
    const allowed = await consumeThinRateLimit(
      request,
      env,
      request.method === "GET"
        ? "profile-share-card"
        : "profile-share-card-request",
      request.method === "GET" ? 60 : 5,
      10 * 60_000,
    );
    if (!allowed) {
      return thinJson(
        { error: { code: "PROFILE_CARD_RATE_LIMITED" } },
        429,
        requestId,
        { "retry-after": "600" },
      );
    }
  } catch {
    return thinJson(
      { error: { code: "PROFILE_CARD_UNAVAILABLE" } },
      503,
      requestId,
      { "retry-after": "60" },
    );
  }

  try {
    const projection = await socialProjection(env, username);
    if (!projection) {
      return thinJson({ error: { code: "PROFILE_NOT_FOUND" } }, 404, requestId);
    }
    if (request.method === "POST") {
      const auth = await authenticatedUser(request, env).catch(() => null);
      if (!auth)
        return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
      if (!auth.sufficientAal) {
        return thinJson(
          { error: { code: "AUTH_MFA_REQUIRED" } },
          401,
          requestId,
        );
      }
      if (auth.userId !== projection.userId) {
        return thinJson(
          { error: { code: "PROFILE_NOT_FOUND" } },
          404,
          requestId,
        );
      }
      const queued = await supabaseRequest(
        env,
        "/rest/v1/rpc/queue_profile_social_artifact",
        {
          method: "POST",
          body: JSON.stringify({
            p_user_id: projection.userId,
            p_reason: "owner_request",
          }),
        },
      );
      if (!queued.ok) throw new Error("PROFILE_CARD_UNAVAILABLE");
      return thinJson(
        { queued: true, generation: await queued.json() },
        202,
        requestId,
        { "retry-after": "2" },
      );
    }

    const artifactResponse = await supabaseRequest(
      env,
      restPath("profile_social_artifacts", {
        select: "object_path,projection_hash",
        username: `eq.${username}`,
        invalidated_at: "is.null",
        limit: "1",
      }),
    );
    if (!artifactResponse.ok) throw new Error("PROFILE_CARD_UNAVAILABLE");
    const artifacts = (await artifactResponse.json()) as Array<{
      object_path: string;
      projection_hash: string;
    }>;
    const artifact = artifacts[0];
    if (!artifact || artifact.projection_hash !== projection.projectionHash) {
      await ensureSocialArtifact(
        env,
        projection.userId,
        "delivery_projection_mismatch",
      );
      return thinJson(
        { error: { code: "PROFILE_CARD_PENDING" } },
        202,
        requestId,
        { "retry-after": "10" },
      );
    }
    const image = await supabaseStorageRequest(
      env,
      `/storage/v1/object/profile-social-cards/${storageObjectPath(artifact.object_path)}`,
    );
    if (!image.ok || !image.body) throw new Error("PROFILE_CARD_UNAVAILABLE");
    return new Response(image.body, {
      status: 200,
      headers: {
        "cache-control": "private, no-store, max-age=0",
        "content-disposition": `attachment; filename="${username}-boardgametaste.png"`,
        "content-type": "image/png",
        "x-content-type-options": "nosniff",
        "x-request-id": requestId,
        "x-boardgametaste-route": "thin-worker",
      },
    });
  } catch {
    return thinJson(
      { error: { code: "PROFILE_CARD_UNAVAILABLE" } },
      503,
      requestId,
      { "retry-after": "60" },
    );
  }
}

function storageObjectPath(path: string) {
  return path.split("/").map(encodeURIComponent).join("/");
}

function byteStream(bytes: Uint8Array) {
  return new ReadableStream<Uint8Array>({
    start(controller) {
      controller.enqueue(bytes);
      controller.close();
    },
  });
}

async function supabaseStorageRequest(
  env: FreeGatewayEnv,
  path: string,
  init: RequestInit = {},
) {
  const base = supabaseBase(env);
  if (!base || !env.SUPABASE_SERVICE_ROLE_KEY) {
    throw new Error("SUPABASE_UNAVAILABLE");
  }
  const headers = new Headers(init.headers);
  setSupabaseApiKeyHeaders(headers, env.SUPABASE_SERVICE_ROLE_KEY);
  return fetch(new URL(path, base), {
    ...init,
    headers,
    signal: init.signal ?? AbortSignal.timeout(20_000),
  });
}

async function profileAvatarPath(env: FreeGatewayEnv, userId: string) {
  const response = await supabaseRequest(
    env,
    restPath("profiles", {
      select: "avatar_path",
      user_id: `eq.${userId}`,
      account_status: "eq.active",
      limit: "1",
    }),
  );
  if (!response.ok) throw new Error("AVATAR_UNAVAILABLE");
  const profile = (
    (await response.json()) as Array<{ avatar_path: string | null }>
  )[0];
  if (!profile) throw new Error("AVATAR_UNAVAILABLE");
  return profile.avatar_path;
}

async function signedAvatarUrl(env: FreeGatewayEnv, path: string) {
  const response = await supabaseStorageRequest(
    env,
    `/storage/v1/object/sign/avatars/${storageObjectPath(path)}`,
    {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ expiresIn: 3_600 }),
    },
  );
  if (!response.ok) throw new Error("AVATAR_UNAVAILABLE");
  const payload = (await response.json()) as {
    signedURL?: string;
    signedUrl?: string;
  };
  const signed = payload.signedURL ?? payload.signedUrl;
  const base = supabaseBase(env);
  if (!signed || !base) throw new Error("AVATAR_UNAVAILABLE");
  return signed.startsWith("http")
    ? signed
    : `${base}/storage/v1${signed.startsWith("/") ? signed : `/${signed}`}`;
}

async function handleThinAvatar(request: Request, env: FreeGatewayEnv) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (
    request.method !== "GET" &&
    request.method !== "POST" &&
    request.method !== "DELETE"
  ) {
    return thinJson({ error: { code: "METHOD_NOT_ALLOWED" } }, 405, requestId);
  }
  if (request.method !== "GET" && !acceptedSameOriginMutation(request)) {
    return thinJson({ error: { code: "ORIGIN_REJECTED" } }, 403, requestId);
  }
  const auth = await authenticatedUser(request, env).catch(() => null);
  if (!auth)
    return thinJson({ error: { code: "AUTH_REQUIRED" } }, 401, requestId);
  if (!auth.sufficientAal) {
    return thinJson({ error: { code: "AUTH_MFA_REQUIRED" } }, 401, requestId);
  }

  let currentPath: string | null;
  try {
    currentPath = await profileAvatarPath(env, auth.userId);
  } catch {
    return thinJson({ error: { code: "AVATAR_UNAVAILABLE" } }, 503, requestId);
  }

  if (request.method === "GET") {
    if (!currentPath) return thinJson({ avatarUrl: null }, 200, requestId);
    try {
      return thinJson(
        { avatarUrl: await signedAvatarUrl(env, currentPath) },
        200,
        requestId,
      );
    } catch {
      return thinJson(
        { error: { code: "AVATAR_UNAVAILABLE" } },
        503,
        requestId,
      );
    }
  }

  const path = `${auth.userId}/avatar-${crypto.randomUUID()}.webp`;
  if (request.method === "DELETE") {
    const cleared = await supabaseRequest(
      env,
      restPath("profiles", {
        user_id: `eq.${auth.userId}`,
        account_status: "eq.active",
        select: "user_id",
      }),
      {
        method: "PATCH",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({ avatar_path: null }),
      },
    ).catch(() => null);
    if (!cleared?.ok) {
      return thinJson(
        { error: { code: "AVATAR_REMOVE_FAILED" } },
        503,
        requestId,
      );
    }
    if (currentPath) {
      await supabaseStorageRequest(
        env,
        `/storage/v1/object/avatars/${storageObjectPath(currentPath)}`,
        { method: "DELETE" },
      ).catch(() => undefined);
    }
    return thinJson({ ok: true }, 200, requestId);
  }

  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2 * 1024 * 1024 + 128 * 1024) {
    return thinJson({ error: { code: "AVATAR_TOO_LARGE" } }, 413, requestId);
  }
  try {
    if (
      !(await consumeThinRateLimit(
        request,
        env,
        "avatar-upload",
        20,
        3_600_000,
      ))
    ) {
      return thinJson(
        { error: { code: "AVATAR_RATE_LIMITED" } },
        429,
        requestId,
        { "retry-after": "3600" },
      );
    }
  } catch {
    return thinJson({ error: { code: "AVATAR_UNAVAILABLE" } }, 503, requestId);
  }
  const form = await request.formData().catch(() => null);
  const file = form?.get("avatar");
  if (!(file instanceof File) || file.size === 0) {
    return thinJson({ error: { code: "AVATAR_REQUIRED" } }, 400, requestId);
  }
  if (file.size > 2 * 1024 * 1024) {
    return thinJson({ error: { code: "AVATAR_TOO_LARGE" } }, 413, requestId);
  }
  if (!env.IMAGES) {
    return thinJson({ error: { code: "AVATAR_UNAVAILABLE" } }, 503, requestId);
  }
  try {
    const input = new Uint8Array(await file.arrayBuffer());
    const info = await env.IMAGES.info(byteStream(input));
    const format = info.format.toLowerCase().replace(/^image\//, "");
    if (
      !("width" in info) ||
      !new Set(["jpeg", "jpg", "png", "webp"]).has(format) ||
      !info.width ||
      !info.height ||
      info.width > 4096 ||
      info.height > 4096
    ) {
      return thinJson({ error: { code: "AVATAR_INVALID" } }, 400, requestId);
    }
    const transformed = await env.IMAGES.input(byteStream(input))
      .transform({
        width: 512,
        height: 512,
        fit: "cover",
        gravity: "auto",
      })
      .output({ format: "image/webp", quality: 82, anim: false });
    const image = new Uint8Array(await transformed.response().arrayBuffer());
    // Form parsing/transformation may outlive the original profile check.
    // No writer can start after deletion, and uploads are bounded well below
    // the durable cleanup job's 15-minute grace period.
    await profileAvatarPath(env, auth.userId);
    const upload = await supabaseStorageRequest(
      env,
      `/storage/v1/object/avatars/${storageObjectPath(path)}`,
      {
        method: "POST",
        headers: {
          "content-type": "image/webp",
          "x-upsert": "true",
          "cache-control": "max-age=3600",
        },
        body: image,
      },
    );
    if (!upload.ok) throw new Error("AVATAR_UPLOAD_FAILED");
    const updated = await supabaseRequest(
      env,
      restPath("profiles", {
        user_id: `eq.${auth.userId}`,
        account_status: "eq.active",
        select: "user_id",
      }),
      {
        method: "PATCH",
        headers: { prefer: "return=representation" },
        body: JSON.stringify({ avatar_path: path }),
      },
    ).catch(() => null);
    if (
      !updated?.ok ||
      ((await updated.json().catch(() => [])) as unknown[]).length !== 1
    ) {
      await supabaseStorageRequest(
        env,
        `/storage/v1/object/avatars/${storageObjectPath(path)}`,
        { method: "DELETE" },
      );
      throw new Error("AVATAR_UPLOAD_FAILED");
    }
    if (currentPath && currentPath !== path) {
      await supabaseStorageRequest(
        env,
        `/storage/v1/object/avatars/${storageObjectPath(currentPath)}`,
        { method: "DELETE" },
      ).catch(() => undefined);
    }
    return thinJson(
      { avatarUrl: await signedAvatarUrl(env, path) },
      201,
      requestId,
    );
  } catch {
    return thinJson(
      { error: { code: "AVATAR_UPLOAD_FAILED" } },
      503,
      requestId,
    );
  }
}

async function secretMatches(provided: string, expected: string | undefined) {
  if (!provided || !expected) return false;
  return constantEqual(await sha256(provided), await sha256(expected));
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

export function createFreeGateway() {
  return {
    async fetch(
      request: Request,
      env: FreeGatewayEnv,
      context?: ExecutionContext,
    ): Promise<Response> {
      const publicUrl = new URL(request.url);

      if (
        (publicUrl.pathname === "/sitemap.xml" ||
          publicUrl.pathname.startsWith("/sitemaps/")) &&
        (request.method === "GET" || request.method === "HEAD")
      ) {
        return catalogSitemap(
          request,
          env.PUBLIC_SITE_URL || publicUrl.origin,
          (path) => supabaseRequest(env, path),
          (assetRequest) => env.ASSETS.fetch(assetRequest),
        );
      }

      // The root asset is also the SPA fallback for dynamic pages. Send actual
      // homepage visits to the public landing page before assets handle them.
      if (publicUrl.pathname === "/") {
        publicUrl.pathname = "/en";
        return Response.redirect(publicUrl.href, 308);
      }

      const publicPage = /^\/en\/(games|u)\/([^/]+)\/?$/.exec(
        publicUrl.pathname,
      );
      if (
        publicPage &&
        (request.method === "GET" || request.method === "HEAD")
      ) {
        // Never embed session-specific data in initial HTML. The browser still
        // obtains its authenticated view using the existing API after loading.
        const anonymous = new Request(request.url, {
          headers: {
            ...(request.headers.get("cf-connecting-ip")
              ? { "cf-connecting-ip": request.headers.get("cf-connecting-ip")! }
              : {}),
          },
        });
        const api =
          publicPage[1] === "games"
            ? await handleThinCatalogGame(
                anonymous,
                env,
                context,
                publicPage[2],
              )
            : await handleThinPublicProfile(anonymous, env, publicPage[2]);
        return publicPageResponse(
          request,
          env.PUBLIC_SITE_URL || publicUrl.origin,
          await env.ASSETS.fetch(new Request(request.url)),
          api,
          publicPage[1] === "games" ? "game" : "profile",
        );
      }

      if (publicUrl.pathname === "/__edge/health") {
        return Response.json(
          {
            status: "ok",
            service: "boardgametaste-free-gateway",
            architecture: "cloudflare-static-supabase",
            compatibilityBackend: false,
          },
          { headers: { "cache-control": "no-store" } },
        );
      }

      if (publicUrl.pathname === "/api/health") {
        const requestId =
          request.headers.get("x-request-id") ?? crypto.randomUUID();
        if (request.method !== "GET") {
          return thinJson(
            { error: { code: "METHOD_NOT_ALLOWED" } },
            405,
            requestId,
          );
        }
        const base = {
          service: "boardgametaste-free-gateway",
          timestamp: new Date().toISOString(),
          requestId,
        };
        if (publicUrl.searchParams.get("deep") !== "1") {
          return thinJson({ ...base, status: "ok" }, 200, requestId);
        }
        const provided =
          request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ??
          "";
        if (!(await secretMatches(provided, env.HEALTHCHECK_SECRET))) {
          return thinJson({ ...base, status: "unauthorized" }, 401, requestId);
        }
        const startedAt = performance.now();
        const database = await supabaseRequest(
          env,
          restPath("account_state_versions", {
            select: "user_id",
            limit: "1",
          }),
          { method: "HEAD" },
        ).catch(() => null);
        const healthy = Boolean(database?.ok);
        return thinJson(
          {
            ...base,
            status: healthy ? "ok" : "degraded",
            dependencies: {
              database: {
                status: healthy ? "ok" : "error",
                latencyMs: Math.round(performance.now() - startedAt),
              },
            },
          },
          healthy ? 200 : 503,
          requestId,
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

      const coverMatch = /^\/api\/catalog\/covers\/(\d+)$/.exec(
        publicUrl.pathname,
      );
      if (coverMatch)
        return handleThinCatalogCover(request, env, coverMatch[1]);

      const catalogGameMatch = /^\/api\/catalog\/games\/(\d+)$/.exec(
        publicUrl.pathname,
      );
      if (catalogGameMatch) {
        return handleThinCatalogGame(
          request,
          env,
          context,
          catalogGameMatch[1],
        );
      }

      if (publicUrl.pathname === "/api/catalog/hot") {
        return handleThinCatalogHot(request, env);
      }

      if (publicUrl.pathname === "/api/catalog/hydration") {
        return handleThinCatalogHydration(request, env, context);
      }

      if (publicUrl.pathname === "/api/catalog/preferences") {
        return handleThinCatalogPreferences(request, env);
      }

      if (publicUrl.pathname === "/api/recommendations/snapshot") {
        return handleThinRecommendationSnapshot(request, env);
      }

      if (publicUrl.pathname === "/api/recommendations/feedback") {
        return handleThinRecommendationFeedback(request, env);
      }

      if (publicUrl.pathname === "/api/me/account") {
        return handleThinAccountDeletion(request, env);
      }

      if (publicUrl.pathname === "/api/events") {
        return handleThinProductEvent(request, env);
      }

      if (publicUrl.pathname === "/api/me/blocks") {
        return handleThinBlocks(request, env);
      }

      const publicProfileMatch = /^\/api\/profiles\/([^/]+)$/.exec(
        publicUrl.pathname,
      );
      if (publicProfileMatch) {
        return handleThinPublicProfile(request, env, publicProfileMatch[1]);
      }

      const profileShareCardMatch =
        /^\/api\/profiles\/([^/]+)\/share-card$/.exec(publicUrl.pathname);
      if (profileShareCardMatch) {
        return handleThinProfileShareCard(
          request,
          env,
          profileShareCardMatch[1],
        );
      }

      const profileBlockMatch = /^\/api\/profiles\/([^/]+)\/block$/.exec(
        publicUrl.pathname,
      );
      if (profileBlockMatch) {
        return handleThinProfileBlock(request, env, profileBlockMatch[1]);
      }

      if (publicUrl.pathname === "/api/reports") {
        return handleThinReport(request, env);
      }

      if (publicUrl.pathname === "/api/moderation/reports") {
        return handleThinModerationReports(request, env);
      }

      if (publicUrl.pathname === "/api/me/avatar") {
        return handleThinAvatar(request, env);
      }

      if (publicUrl.pathname === "/api/auth/oauth-consent") {
        return handleOAuthConsent(request, env);
      }

      if (publicUrl.pathname === "/api/auth/oauth-activate") {
        return handleOAuthActivation(request, env);
      }

      if (isDynamicGatewayPath(publicUrl.pathname)) {
        return jsonError(404, "ROUTE_NOT_FOUND");
      }
      return env.ASSETS.fetch(request);
    },
  };
}

export default createFreeGateway();
