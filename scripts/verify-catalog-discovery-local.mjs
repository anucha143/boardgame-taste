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
let expectedSnapshotId = process.env.CATALOG_VERIFY_SNAPSHOT_ID;
const EXPECTED_ROW_COUNT = Number(
  process.env.CATALOG_VERIFY_EXPECTED_ROWS ?? 179619,
);
const EXPECTED_SOURCE_SHA256 =
  process.env.CATALOG_VERIFY_SOURCE_SHA256 ??
  "63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9";
const SORTS = ["relevance", "rank", "rating", "name", "year", "complexity"];
const PAGE_LIMIT = 24;
const PAGES_PER_SORT = 2;
const MAX_REQUESTS_PER_WINDOW = 60;
const TITLE_SEARCH_P95_LIMIT_MS = 300;
const BROWSE_FILTER_P95_LIMIT_MS = 400;
const DEEP_RPC_P95_LIMIT_MS = 400;
const DEEP_RPC_MAX_DEGRADATION_MS = 150;
const WARM_SAMPLES_PER_SCENARIO = 20;
const RATE_LIMIT_RESET_MS = 61_000;

let serverProcess;
let pool;
let requestCount = 0;
let requestWindowCount = 0;
let requestWindows = 1;
let firstHttpRequest = true;
const samples = [];
const deepRpcSamples = [];
const queryPlans = [];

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
       from public.bgg_catalog_items i
       where i.snapshot_id = s.id and i.game_rank is not null
      ) as ranked_count,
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
    (expectedSnapshotId && snapshot.id !== expectedSnapshotId) ||
    snapshot.valid_row_count !== EXPECTED_ROW_COUNT ||
    snapshot.item_count !== EXPECTED_ROW_COUNT ||
    snapshot.source_sha256 !== EXPECTED_SOURCE_SHA256
  ) {
    throw new Error(
      "The active local snapshot does not match the expected count/checksum or requested identity.",
    );
  }
  expectedSnapshotId ??= snapshot.id;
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

async function requestDiscovery(
  params,
  { label, sort, pageType, scenario = label },
) {
  requestCount += 1;
  requestWindowCount += 1;
  if (requestWindowCount > MAX_REQUESTS_PER_WINDOW) {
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
    scenario,
    sort,
    pageType,
    durationMs: Math.round(durationMs * 100) / 100,
    payloadBytes: Buffer.byteLength(bodyText, "utf8"),
    returnedRows: payload.items.length,
    resultCount: payload.resultCount,
  });
  return payload;
}

async function beginFreshRateLimitWindow() {
  await new Promise((resolve) => setTimeout(resolve, RATE_LIMIT_RESET_MS));
  requestWindowCount = 0;
  requestWindows += 1;
}

function referenceOrder(sort) {
  const shared = "rank_key asc, rating_key desc, name_key asc, bgg_id asc";
  if (sort === "relevance") return `sort_score desc, ${shared}`;
  if (sort === "rank") return shared;
  if (sort === "rating") {
    return "rating_key desc, rank_key asc, name_key asc, bgg_id asc";
  }
  if (sort === "name") return "name_key asc, bgg_id asc";
  if (sort === "year") {
    return `year_key desc, ${shared}`;
  }
  if (sort === "complexity") {
    return `complexity_key asc, ${shared}`;
  }
  throw new Error(`Unsupported reference sort: ${sort}`);
}

async function readReferenceRows(sort, offset, limit, query = "") {
  const normalizedQuery = query.trim().toLocaleLowerCase("en-US");
  const result = await pool.query(
    `
      with reference_rows as (
        select i.bgg_id,
          case
            when $4 = '' then 0
            when i.normalized_name = $4 then 3
            when i.normalized_name like $4 || '%' then 2
            else 1
          end::integer as sort_score,
          coalesce(i.game_rank, 2147483647)::integer as rank_key,
          coalesce(i.average_rating, -1)::numeric as rating_key,
          i.normalized_name as name_key,
          coalesce(g.year_published, 0)::integer as year_key,
          coalesce(g.complexity_weight, 999)::numeric as complexity_key
        from public.bgg_catalog_items i
        left join public.games g on g.bgg_id = i.bgg_id
        where i.snapshot_id = $1
          and (
            $4 = ''
            or i.normalized_name = $4
            or i.normalized_name like $4 || '%'
            or i.normalized_name % $4
          )
      )
      select * from reference_rows
      order by ${referenceOrder(sort)}
      limit $2 offset $3
    `,
    [expectedSnapshotId, limit, offset, normalizedQuery],
  );
  return result.rows;
}

async function verifySort(sort, expectedCount) {
  const allItems = [];
  let cursor;
  let resultCount;
  let snapshotAt;
  let firstCursor;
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
    firstCursor ??= cursor;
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
  const expectedIds = (await readReferenceRows(sort, 0, allItems.length)).map(
    (row) => row.bgg_id,
  );
  if (
    expectedIds.length !== allItems.length ||
    expectedIds.some((id, index) => id !== allItems[index].bggId)
  ) {
    throw new Error(
      `${sort} HTTP pagination diverged from the independent table order.`,
    );
  }
  return firstCursor;
}

async function verifyQueriedRelevancePagination() {
  const query = "azul";
  const limit = 2;
  const pages = 3;
  const expected = await readReferenceRows(
    "relevance",
    0,
    limit * pages,
    query,
  );
  if (new Set(expected.map((row) => row.sort_score)).size < 2) {
    throw new Error(
      "Queried relevance fixture did not cross a score-group boundary.",
    );
  }

  const actualIds = [];
  let cursor;
  for (let page = 0; page < pages; page += 1) {
    const payload = await requestDiscovery(
      { q: query, sort: "relevance", limit, cursor },
      {
        label: `queried-relevance-page-${page + 1}`,
        scenario: "queried-relevance-continuity",
        sort: "relevance",
        pageType: page === 0 ? "first-page" : "cursor-page",
      },
    );
    actualIds.push(...payload.items.map((item) => item.bggId));
    cursor = payload.pageInfo.nextCursor;
    if (page < pages - 1 && !cursor) {
      throw new Error(
        "Queried relevance pagination ended before the boundary.",
      );
    }
  }
  if (
    actualIds.length !== expected.length ||
    actualIds.some((id, index) => id !== expected[index].bgg_id)
  ) {
    throw new Error(
      "Queried relevance HTTP pagination diverged from independent scoring order.",
    );
  }
}

function rpcValues(sort, anchor) {
  return [
    expectedSnapshotId,
    sort,
    PAGE_LIMIT,
    anchor.bgg_id,
    anchor.sort_score,
    anchor.rank_key,
    anchor.rating_key,
    anchor.name_key,
    anchor.year_key,
    anchor.complexity_key,
  ];
}

async function verifyDeepRpcPagination(sort, snapshot) {
  const offsets = [
    0,
    1000,
    snapshot.ranked_count - 1,
    snapshot.ranked_count,
    100000,
    snapshot.valid_row_count - 2,
  ].filter(
    (offset, index, values) =>
      offset >= 0 &&
      offset < snapshot.valid_row_count - 1 &&
      values.indexOf(offset) === index,
  );

  for (const offset of offsets) {
    const [anchor] = await readReferenceRows(sort, offset, 1);
    const expected = await readReferenceRows(sort, offset + 1, PAGE_LIMIT);
    const result = await pool.query(
      `
        select bgg_id, result_count, detail_count
        from public.discover_bgg_catalog(
          p_snapshot_id => $1, p_query => '', p_sort => $2, p_limit => $3,
          p_after_bgg_id => $4, p_after_score => $5, p_after_rank => $6,
          p_after_rating => $7, p_after_name => $8, p_after_year => $9,
          p_after_complexity => $10, p_include_metadata => false
        )
      `,
      rpcValues(sort, anchor),
    );
    if (
      result.rows.length !== expected.length ||
      result.rows.some((row, index) => row.bgg_id !== expected[index].bgg_id)
    ) {
      throw new Error(
        `${sort} deep cursor page diverged from independent order after offset ${offset}.`,
      );
    }
    if (
      result.rows.some(
        (row) => row.result_count !== null || row.detail_count !== null,
      )
    ) {
      throw new Error(
        `${sort} deep cursor page unexpectedly computed metadata.`,
      );
    }
  }

  const explainOffset = offsets.at(-1);
  const [anchor] = await readReferenceRows(sort, explainOffset, 1);
  const explained = await pool.query(
    `
      explain (analyze, buffers, format json)
      select bgg_id from public.discover_bgg_catalog(
        p_snapshot_id => $1, p_query => '', p_sort => $2, p_limit => $3,
        p_after_bgg_id => $4, p_after_score => $5, p_after_rank => $6,
        p_after_rating => $7, p_after_name => $8, p_after_year => $9,
        p_after_complexity => $10, p_include_metadata => false
      )
    `,
    rpcValues(sort, anchor),
  );
  const document = explained.rows[0]["QUERY PLAN"];
  const root = (
    typeof document === "string" ? JSON.parse(document) : document
  )[0];
  queryPlans.push({
    sort,
    anchorOffset: explainOffset,
    nodeType: root.Plan["Node Type"],
    planningTimeMs: root["Planning Time"],
    executionTimeMs: root["Execution Time"],
    sharedHitBlocks: root.Plan["Shared Hit Blocks"] ?? 0,
    sharedReadBlocks: root.Plan["Shared Read Blocks"] ?? 0,
  });
}

async function collectDeepRpcLatency(snapshot) {
  const depths = [
    ["shallow", 0],
    ["rank-boundary", snapshot.ranked_count - 1],
    ["offset-100000", 100000],
    ["end", snapshot.valid_row_count - 2],
  ];
  for (const [depth, offset] of depths) {
    const [anchor] = await readReferenceRows("rank", offset, 1);
    const expected = await readReferenceRows("rank", offset + 1, PAGE_LIMIT);
    for (let index = 0; index < WARM_SAMPLES_PER_SCENARIO; index += 1) {
      const startedAt = performance.now();
      const result = await pool.query(
        `
          select bgg_id
          from public.discover_bgg_catalog(
            p_snapshot_id => $1, p_query => '', p_sort => $2, p_limit => $3,
            p_after_bgg_id => $4, p_after_score => $5, p_after_rank => $6,
            p_after_rating => $7, p_after_name => $8, p_after_year => $9,
            p_after_complexity => $10, p_include_metadata => false
          )
        `,
        rpcValues("rank", anchor),
      );
      const durationMs = performance.now() - startedAt;
      if (
        result.rows.length !== expected.length ||
        result.rows.some(
          (row, rowIndex) => row.bgg_id !== expected[rowIndex].bgg_id,
        )
      ) {
        throw new Error(`Deep rank latency sample failed at ${depth}.`);
      }
      deepRpcSamples.push({
        depth,
        offset,
        durationMs: Math.round(durationMs * 100) / 100,
      });
    }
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

async function collectWarmLatencySamples(rankCursor) {
  const scenarios = [
    {
      scenario: "title-exact-warm",
      params: { q: "Azul", limit: PAGE_LIMIT },
      sort: "relevance",
      pageType: "first-page",
    },
    {
      scenario: "browse-rank-cursor-warm",
      params: { sort: "rank", limit: PAGE_LIMIT, cursor: rankCursor },
      sort: "rank",
      pageType: "cursor-page",
    },
    {
      scenario: "filter-players-duration-warm",
      params: { players: 4, maxMinutes: 60, limit: PAGE_LIMIT },
      sort: "relevance",
      pageType: "first-page",
    },
  ];
  for (const scenario of scenarios.slice(0, 1)) {
    for (let index = 0; index < WARM_SAMPLES_PER_SCENARIO; index += 1) {
      await requestDiscovery(scenario.params, {
        label: `${scenario.scenario}-${index + 1}`,
        scenario: scenario.scenario,
        sort: scenario.sort,
        pageType: scenario.pageType,
      });
    }
  }
  await beginFreshRateLimitWindow();
  for (const scenario of scenarios.slice(1)) {
    for (let index = 0; index < WARM_SAMPLES_PER_SCENARIO; index += 1) {
      await requestDiscovery(scenario.params, {
        label: `${scenario.scenario}-${index + 1}`,
        scenario: scenario.scenario,
        sort: scenario.sort,
        pageType: scenario.pageType,
      });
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
    const key = sample.scenario;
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

function deepRpcLatencySummary() {
  const groups = new Map();
  for (const sample of deepRpcSamples) {
    const group = groups.get(sample.depth) ?? [];
    group.push(sample);
    groups.set(sample.depth, group);
  }
  return [...groups.entries()].map(([depth, group]) => ({
    depth,
    offset: group[0].offset,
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
  }));
}

function enforceLatencyThresholds() {
  const thresholds = [
    ["title-exact-warm", TITLE_SEARCH_P95_LIMIT_MS],
    ["browse-rank-cursor-warm", BROWSE_FILTER_P95_LIMIT_MS],
    ["filter-players-duration-warm", BROWSE_FILTER_P95_LIMIT_MS],
  ];
  for (const [scenario, limitMs] of thresholds) {
    const durations = samples
      .filter((sample) => sample.scenario === scenario && !sample.coldStart)
      .map((sample) => sample.durationMs);
    if (durations.length !== WARM_SAMPLES_PER_SCENARIO) {
      throw new Error(`${scenario} did not collect enough warm samples.`);
    }
    const p95Ms = percentile(durations, 0.95);
    if (p95Ms > limitMs) {
      throw new Error(
        `${scenario} p95 ${p95Ms}ms exceeded the ${limitMs}ms threshold.`,
      );
    }
  }

  const deepSummary = deepRpcLatencySummary();
  const shallowP95 = deepSummary.find(
    (group) => group.depth === "shallow",
  )?.p95Ms;
  if (shallowP95 === undefined) {
    throw new Error("Deep RPC latency did not collect a shallow baseline.");
  }
  for (const group of deepSummary) {
    if (group.samples !== WARM_SAMPLES_PER_SCENARIO) {
      throw new Error(
        `${group.depth} did not collect enough deep RPC samples.`,
      );
    }
    if (group.p95Ms > DEEP_RPC_P95_LIMIT_MS) {
      throw new Error(
        `${group.depth} RPC p95 ${group.p95Ms}ms exceeded ${DEEP_RPC_P95_LIMIT_MS}ms.`,
      );
    }
    if (group.p95Ms > shallowP95 + DEEP_RPC_MAX_DEGRADATION_MS) {
      throw new Error(
        `${group.depth} RPC p95 degraded by more than ${DEEP_RPC_MAX_DEGRADATION_MS}ms from shallow.`,
      );
    }
  }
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

  let rankCursor;
  for (const sort of SORTS) {
    const firstCursor = await verifySort(sort, before.valid_row_count);
    if (sort === "rank") rankCursor = firstCursor;
    await verifyDeepRpcPagination(sort, before);
  }
  await verifyQueriedRelevancePagination();
  await verifySearchAndFilters(before.valid_row_count);
  await verifyNullBoundaries();
  await collectDeepRpcLatency(before);
  await collectWarmLatencySamples(rankCursor);
  enforceLatencyThresholds();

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
        requestWindows,
        coldStartMs: coldStart?.durationMs ?? null,
        latency: latencySummary(),
        deepRpcLatency: deepRpcLatencySummary(),
        queryPlans,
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
      deepRpcLatency: deepRpcLatencySummary(),
    }),
  );
  process.exitCode = 1;
} finally {
  stopLocalNext();
  if (pool) await pool.end();
}
