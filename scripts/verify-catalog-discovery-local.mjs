import { execFileSync, spawn, spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";

import pg from "pg";

const { Pool } = pg;
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const PORT = Number(process.env.CATALOG_VERIFY_PORT ?? 3198);
const BASE_URL = `http://127.0.0.1:${PORT}`;
const EXPECTED_SNAPSHOT_ID =
  process.env.CATALOG_VERIFY_SNAPSHOT_ID ??
  "32d21d6c-27a6-48b5-9893-b3a2f310bb7a";
const EXPECTED_ROW_COUNT = Number(
  process.env.CATALOG_VERIFY_EXPECTED_ROWS ?? 179619,
);
const EXPECTED_SOURCE_SHA256 =
  process.env.CATALOG_VERIFY_SOURCE_SHA256 ??
  "63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9";
const SORTS = ["relevance", "rank", "rating", "name", "year", "complexity"];
const PAGE_LIMIT = 24;
const PAGES_PER_SORT = 6;
const MAX_REQUESTS = 60;

let serverProcess;
let pool;
let requestCount = 0;
let firstHttpRequest = true;
const samples = [];

function localSupabaseStatus() {
  const command = process.execPath;
  const cli = path.join(
    ROOT,
    "node_modules",
    "supabase",
    "dist",
    "supabase.js",
  );
  let output;
  try {
    output = execFileSync(command, [cli, "status", "-o", "env"], {
      cwd: ROOT,
      encoding: "utf8",
      stdio: ["ignore", "pipe", "pipe"],
    });
  } catch {
    throw new Error(
      "Local Supabase is unavailable. Start the disposable local instance before running this harness.",
    );
  }

  const values = {};
  for (const line of output.split(/\r?\n/u)) {
    const match =
      /^(API_URL|ANON_KEY|PUBLISHABLE_KEY|SERVICE_ROLE_KEY|SECRET_KEY|DB_URL)=(.*)$/u.exec(
        line,
      );
    if (match) {
      values[match[1]] = match[2].trim().replace(/^"(.*)"$/u, "$1");
    }
  }
  values.ANON_KEY ??= values.PUBLISHABLE_KEY;
  values.SERVICE_ROLE_KEY ??= values.SECRET_KEY;
  for (const key of ["API_URL", "ANON_KEY", "SERVICE_ROLE_KEY", "DB_URL"]) {
    if (!values[key]) {
      throw new Error(`Local Supabase status did not provide ${key}.`);
    }
  }
  return values;
}

function assertLocalDatabaseUrl(value) {
  const parsed = new URL(value);
  if (!["127.0.0.1", "localhost", "::1"].includes(parsed.hostname)) {
    throw new Error("Refusing to verify a non-local database.");
  }
}

async function readSnapshot() {
  const result = await pool.query(`
    select
      id::text,
      status,
      valid_row_count::integer as valid_row_count,
      row_count::integer as row_count,
      source_sha256,
      activated_at::text,
      (select count(*)::integer
       from public.bgg_catalog_items i
       where i.snapshot_id = s.id
      ) as item_count,
      (select count(*)::integer
       from public.bgg_catalog_items i
       where i.snapshot_id = s.id and i.game_rank is null
      ) as unranked_count,
      (select count(*)::integer
       from (
         select normalized_name
         from public.bgg_catalog_items i
         where i.snapshot_id = s.id
         group by normalized_name
         having count(*) > 1
       ) duplicate_names
      ) as duplicate_name_groups
    from public.bgg_catalog_snapshots s
    where s.status = 'active'
    order by s.activated_at desc
    limit 1
  `);
  if (result.rows.length !== 1) {
    throw new Error("Expected exactly one active local catalog snapshot.");
  }
  const snapshot = result.rows[0];
  if (
    snapshot.id !== EXPECTED_SNAPSHOT_ID ||
    snapshot.valid_row_count !== EXPECTED_ROW_COUNT ||
    snapshot.item_count !== EXPECTED_ROW_COUNT ||
    snapshot.source_sha256 !== EXPECTED_SOURCE_SHA256
  ) {
    throw new Error(
      "The active local snapshot does not match the expected rehearsal identity/count/checksum.",
    );
  }
  return snapshot;
}

function startLocalNext(status) {
  const nextCommand = process.execPath;
  const nextScript = path.join(
    ROOT,
    "node_modules",
    "next",
    "dist",
    "bin",
    "next",
  );
  const childEnv = {
    ...process.env,
    APP_DATA_MODE: "supabase",
    BGG_ADAPTER_MODE: "fixture",
    VERCEL_ENV: "development",
    NEXT_PUBLIC_SITE_URL: BASE_URL,
    NEXT_PUBLIC_SUPABASE_URL: status.API_URL,
    NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY: status.ANON_KEY,
    SUPABASE_SERVICE_ROLE_KEY: status.SERVICE_ROLE_KEY,
    CATALOG_DISCOVERY_CURSOR_SECRET: randomBytes(32).toString("base64url"),
    RATE_LIMIT_SECRET: randomBytes(32).toString("base64url"),
    LOG_LEVEL: "silent",
    PORT: String(PORT),
  };
  serverProcess = spawn(
    nextCommand,
    [nextScript, "dev", "--hostname", "127.0.0.1", "--port", String(PORT)],
    {
      cwd: ROOT,
      env: childEnv,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    },
  );
  serverProcess.stdout.resume();
  serverProcess.stderr.resume();
}

async function waitForServer() {
  const deadline = Date.now() + 45_000;
  while (Date.now() < deadline) {
    if (serverProcess.exitCode !== null) {
      throw new Error(
        "Local Next server exited before the verification route was ready.",
      );
    }
    try {
      const response = await fetch(`${BASE_URL}/api/health`, {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) return;
    } catch {
      // The dev server may still be compiling the route.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("Local Next server did not become ready within 45 seconds.");
}

function addSample(sample) {
  samples.push({ ...sample, coldStart: firstHttpRequest });
  firstHttpRequest = false;
}

async function requestDiscovery(params, { label, sort, pageType }) {
  requestCount += 1;
  if (requestCount > MAX_REQUESTS) {
    throw new Error(
      "Verification request budget exceeded the public route limit.",
    );
  }
  const url = new URL("/api/catalog/discover", BASE_URL);
  for (const [key, value] of Object.entries(params)) {
    if (value !== undefined && value !== null && value !== "") {
      url.searchParams.set(key, String(value));
    }
  }
  const startedAt = performance.now();
  const response = await fetch(url, {
    headers: {
      "x-forwarded-for": `198.51.100.${(PORT % 200) + 1}`,
    },
    signal: AbortSignal.timeout(20_000),
  });
  const bodyText = await response.text();
  const durationMs = performance.now() - startedAt;
  if (!response.ok) {
    throw new Error(`${label} returned HTTP ${response.status}.`);
  }
  let payload;
  try {
    payload = JSON.parse(bodyText);
  } catch {
    throw new Error(`${label} returned invalid JSON.`);
  }
  if (!Array.isArray(payload.items) || !payload.pageInfo) {
    throw new Error(`${label} returned an invalid discovery payload.`);
  }
  addSample({
    label,
    sort,
    pageType,
    durationMs: Math.round(durationMs * 100) / 100,
    payloadBytes: Buffer.byteLength(bodyText, "utf8"),
    returnedRows: payload.items.length,
    resultCount: payload.resultCount,
  });
  return payload;
}

async function readExpectedIds(sort, count) {
  const ids = [];
  let position;
  while (ids.length < count) {
    const limit = Math.min(49, count - ids.length);
    const values = [
      EXPECTED_SNAPSHOT_ID,
      sort,
      limit,
      position?.bgg_id ?? null,
      position?.sort_score ?? null,
      position?.rank_key ?? null,
      position?.rating_key ?? null,
      position?.name_key ?? null,
      position?.year_key ?? null,
      position?.complexity_key ?? null,
    ];
    const result = await pool.query(
      `
        select bgg_id, sort_score, rank_key, rating_key, name_key,
          year_key, complexity_key
        from public.discover_bgg_catalog(
          p_snapshot_id => $1,
          p_query => '',
          p_sort => $2,
          p_limit => $3,
          p_after_bgg_id => $4,
          p_after_score => $5,
          p_after_rank => $6,
          p_after_rating => $7,
          p_after_name => $8,
          p_after_year => $9,
          p_after_complexity => $10,
          p_include_metadata => false
        )
      `,
      values,
    );
    if (result.rows.length === 0) break;
    ids.push(...result.rows.map((row) => row.bgg_id));
    position = result.rows.at(-1);
  }
  return ids;
}

async function verifySort(sort, expectedCount) {
  const allItems = [];
  let cursor;
  let resultCount;
  let snapshotAt;
  for (let page = 0; page < PAGES_PER_SORT; page += 1) {
    const payload = await requestDiscovery(
      { sort, limit: PAGE_LIMIT, cursor },
      {
        label: `sort-${sort}-page-${page + 1}`,
        sort,
        pageType: page === 0 ? "first-page" : "cursor-page",
      },
    );
    resultCount ??= payload.resultCount;
    snapshotAt ??= payload.catalogSnapshotAt;
    if (
      payload.resultCount !== resultCount ||
      payload.catalogSnapshotAt !== snapshotAt
    ) {
      throw new Error(`${sort} pagination changed snapshot metadata.`);
    }
    allItems.push(...payload.items);
    cursor = payload.pageInfo.nextCursor;
    if (!cursor) break;
  }
  const ids = allItems.map((item) => item.bggId);
  if (new Set(ids).size !== ids.length) {
    throw new Error(`${sort} pagination returned a duplicate BGG ID.`);
  }
  if (
    resultCount !== expectedCount ||
    allItems.length !== PAGE_LIMIT * PAGES_PER_SORT
  ) {
    throw new Error(
      `${sort} pagination did not return the expected rehearsal page shape.`,
    );
  }
  const expectedIds = await readExpectedIds(sort, allItems.length);
  if (
    expectedIds.length !== allItems.length ||
    expectedIds.some((id, index) => id !== allItems[index].bggId)
  ) {
    throw new Error(
      `${sort} HTTP pagination diverged from the local RPC order.`,
    );
  }

  const warm = await requestDiscovery(
    { sort, limit: PAGE_LIMIT },
    { label: `sort-${sort}-warm-first`, sort, pageType: "first-page" },
  );
  if (warm.resultCount !== expectedCount || warm.items.length !== PAGE_LIMIT) {
    throw new Error(`${sort} warm first page returned unexpected metadata.`);
  }
}

async function verifySearchAndFilters(expectedCount) {
  const variants = [
    ["search-exact", { q: "Azul" }, false],
    ["search-prefix", { q: "Azu" }, false],
    ["search-fuzzy", { q: "zul" }, false],
    ["search-no-result", { q: "qzxvjj" }, true],
    ["filter-players-duration", { players: 4, maxMinutes: 60 }, false],
    [
      "filter-complexity-type",
      { complexity: "easy", type: "boardgame" },
      false,
    ],
    ["filter-category", { category: "abstract strategy" }, false],
    ["filter-mechanic", { mechanic: "tile placement" }, false],
  ];
  for (const [label, params, expectEmpty] of variants) {
    const payload = await requestDiscovery(
      { ...params, limit: PAGE_LIMIT },
      { label, sort: "relevance", pageType: "first-page" },
    );
    if (payload.coverage !== "hydrated-subset" && label.startsWith("filter-")) {
      throw new Error(`${label} did not report hydrated-subset coverage.`);
    }
    if (expectEmpty) {
      if (payload.items.length !== 0 || payload.resultCount !== 0) {
        throw new Error(
          `${label} did not return an authoritative empty result.`,
        );
      }
    } else if (payload.items.length === 0 || payload.resultCount === 0) {
      throw new Error(`${label} unexpectedly returned no catalog rows.`);
    }
    if (label === "search-exact" && payload.items[0]?.primaryName !== "Azul") {
      throw new Error("Exact title search did not return Azul first.");
    }
    if (!expectEmpty && payload.resultCount > expectedCount) {
      throw new Error(`${label} returned an impossible result count.`);
    }
  }
}

async function verifyNullBoundaries() {
  const cases = [
    ["rank-unranked-boundary", { q: "daxu", sort: "rank" }, "gameRank"],
    ["year-null-boundary", { q: "ca", sort: "year" }, "yearPublished"],
    [
      "complexity-null-boundary",
      { q: "ca", sort: "complexity" },
      "complexityWeight",
    ],
  ];
  for (const [label, params, field] of cases) {
    const first = await requestDiscovery(
      { ...params, limit: 1 },
      { label: `${label}-first`, sort: params.sort, pageType: "first-page" },
    );
    const second = await requestDiscovery(
      { ...params, limit: 1, cursor: first.pageInfo.nextCursor },
      { label: `${label}-second`, sort: params.sort, pageType: "cursor-page" },
    );
    if (first.items.length !== 1 || first.items[0][field] === null) {
      throw new Error(
        `${label} did not start with a hydrated/non-sentinel value.`,
      );
    }
    if (second.items.length !== 1 || second.items[0][field] !== null) {
      throw new Error(
        `${label} did not transition into the null/sentinel group.`,
      );
    }
  }
}

function percentile(values, fraction) {
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.max(0, Math.ceil(sorted.length * fraction) - 1)];
}

function latencySummary() {
  const groups = new Map();
  for (const sample of samples) {
    const kind = sample.label.startsWith("sort-")
      ? "unfiltered"
      : sample.label.startsWith("search-")
        ? "title-search"
        : sample.label.startsWith("filter-")
          ? "hydrated-filter"
          : "boundary";
    const key = `${sample.sort}:${sample.pageType}:${kind}`;
    const group = groups.get(key) ?? [];
    group.push(sample);
    groups.set(key, group);
  }
  return [...groups.entries()].map(([key, group]) => ({
    key,
    samples: group.length,
    p50Ms: percentile(
      group.map((sample) => sample.durationMs),
      0.5,
    ),
    p95Ms: percentile(
      group.map((sample) => sample.durationMs),
      0.95,
    ),
    maxMs: Math.max(...group.map((sample) => sample.durationMs)),
    payloadBytesMax: Math.max(...group.map((sample) => sample.payloadBytes)),
    returnedRows: group.map((sample) => sample.returnedRows),
  }));
}

function stopLocalNext() {
  if (!serverProcess || serverProcess.exitCode !== null) return;
  if (process.platform === "win32") {
    spawnSync("taskkill", ["/pid", String(serverProcess.pid), "/t", "/f"], {
      stdio: "ignore",
      windowsHide: true,
    });
  } else {
    serverProcess.kill("SIGTERM");
  }
}

async function main() {
  const status = localSupabaseStatus();
  assertLocalDatabaseUrl(status.DB_URL);
  pool = new Pool({ connectionString: status.DB_URL, max: 2 });
  const before = await readSnapshot();
  startLocalNext(status);
  await waitForServer();

  for (const sort of SORTS) {
    await verifySort(sort, before.valid_row_count);
  }
  await verifySearchAndFilters(before.valid_row_count);
  await verifyNullBoundaries();

  const after = await readSnapshot();
  if (
    after.id !== before.id ||
    after.valid_row_count !== before.valid_row_count ||
    after.item_count !== before.item_count ||
    after.source_sha256 !== before.source_sha256
  ) {
    throw new Error(
      "The local active catalog snapshot changed during verification.",
    );
  }

  const coldStart = samples.find((sample) => sample.coldStart);
  console.log(
    JSON.stringify(
      {
        status: "ok",
        environment: {
          baseUrl: BASE_URL,
          platform: process.platform,
          release: os.release(),
          node: process.version,
          localSupabase: true,
        },
        snapshot: { before, after },
        requests: requestCount,
        coldStartMs: coldStart?.durationMs ?? null,
        latency: latencySummary(),
      },
      null,
      2,
    ),
  );
}

try {
  await main();
} catch (error) {
  console.error(
    JSON.stringify({
      status: "failed",
      message:
        error instanceof Error ? error.message : "unknown verification failure",
      requests: requestCount,
    }),
  );
  process.exitCode = 1;
} finally {
  stopLocalNext();
  if (pool) await pool.end();
}
