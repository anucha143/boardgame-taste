import { spawn } from "node:child_process";
import { fileURLToPath, pathToFileURL } from "node:url";

const EXPECTED_ROWS = Number(
  process.env.CATALOG_ROLLOUT_EXPECTED_ROWS ?? 179_619,
);
const PORT = Number(process.env.CATALOG_ROLLOUT_PORT ?? 3_199);
const REQUEST_TIMEOUT_MS = Number(
  process.env.CATALOG_ROLLOUT_REQUEST_TIMEOUT_MS ?? 30_000,
);
const WARMUP_REQUESTS = Number(
  process.env.CATALOG_ROLLOUT_WARMUP_REQUESTS ?? 2,
);
const SAMPLE_REQUESTS = Number(
  process.env.CATALOG_ROLLOUT_SAMPLE_REQUESTS ?? 15,
);

const TITLE_P95_LIMIT_MS = Number(
  process.env.CATALOG_ROLLOUT_TITLE_P95_MS ?? 300,
);
const BROWSE_P95_LIMIT_MS = Number(
  process.env.CATALOG_ROLLOUT_BROWSE_P95_MS ?? 400,
);

const scenarios = [
  {
    name: "title-search",
    path: "/api/catalog/discover?q=azul",
    p95LimitMs: TITLE_P95_LIMIT_MS,
    validate(payload) {
      if (!payload.items?.some((item) => /azul/i.test(item.primaryName))) {
        throw new Error("title search did not return an Azul title");
      }
    },
  },
  {
    name: "rank-browse",
    path: "/api/catalog/discover?sort=rank",
    p95LimitMs: BROWSE_P95_LIMIT_MS,
    validate(payload) {
      assertFullSnapshot(payload);
      if (payload.items?.[0]?.gameRank !== 1) {
        throw new Error("rank browse did not start at game rank 1");
      }
    },
  },
  {
    name: "name-browse",
    path: "/api/catalog/discover?sort=name",
    p95LimitMs: BROWSE_P95_LIMIT_MS,
    validate(payload) {
      assertFullSnapshot(payload);
      if (!payload.items?.length) {
        throw new Error("name browse returned no items");
      }
    },
  },
];

function assertFullSnapshot(payload) {
  if (payload.resultCount !== EXPECTED_ROWS) {
    throw new Error(
      `expected ${EXPECTED_ROWS} indexed games, received ${payload.resultCount}`,
    );
  }
  if (payload.coverage !== "full-title-index") {
    throw new Error(`unexpected catalog coverage: ${payload.coverage}`);
  }
}

export function percentile(values, quantile) {
  if (!values.length) return 0;
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.ceil(sorted.length * quantile) - 1];
}

export function assertSafeTarget(baseUrl) {
  const hostname = new URL(baseUrl).hostname.toLowerCase();
  const productionHosts = new Set([
    "boardgame-taste.vercel.app",
    "boardgame-taste-shiniji123s-projects.vercel.app",
  ]);
  if (
    productionHosts.has(hostname) &&
    process.env.CATALOG_ROLLOUT_ALLOW_PRODUCTION !== "1"
  ) {
    throw new Error(
      "Refusing to load test production. Use a local or protected preview target.",
    );
  }
}

async function requestJson(baseUrl, path) {
  const startedAt = performance.now();
  const response = await fetch(new URL(path, baseUrl), {
    headers: { accept: "application/json", "cache-control": "no-cache" },
    signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  });
  const durationMs = performance.now() - startedAt;
  const text = await response.text();
  let payload;
  try {
    payload = JSON.parse(text);
  } catch {
    throw new Error(`${path} returned non-JSON status ${response.status}`);
  }
  if (!response.ok) {
    throw new Error(
      `${path} returned ${response.status}: ${payload.error?.code ?? "unknown"}`,
    );
  }
  return { durationMs, payload };
}

async function waitForServer(baseUrl, child) {
  const deadline = Date.now() + 60_000;
  while (Date.now() < deadline) {
    if (child.exitCode !== null) {
      throw new Error(`local server exited with code ${child.exitCode}`);
    }
    try {
      const response = await fetch(new URL("/api/health", baseUrl), {
        signal: AbortSignal.timeout(2_000),
      });
      if (response.ok) return;
    } catch {
      // The server is still starting.
    }
    await new Promise((resolve) => setTimeout(resolve, 500));
  }
  throw new Error("local server did not become healthy within 60 seconds");
}

function startLocalServer() {
  const nextCli = fileURLToPath(
    new URL("../node_modules/next/dist/bin/next", import.meta.url),
  );
  return spawn(
    process.execPath,
    [nextCli, "start", "-H", "127.0.0.1", "-p", String(PORT)],
    {
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
      windowsHide: true,
    },
  );
}

async function run() {
  const configuredBaseUrl = process.env.CATALOG_ROLLOUT_BASE_URL;
  const baseUrl = configuredBaseUrl ?? `http://127.0.0.1:${PORT}`;
  assertSafeTarget(baseUrl);
  const child = configuredBaseUrl ? null : startLocalServer();
  const serverErrors = [];
  child?.stdout.on("data", () => {
    // Drain structured request logs so the child cannot block on a full pipe.
  });
  child?.stderr.on("data", (chunk) => serverErrors.push(String(chunk)));

  try {
    if (child) await waitForServer(baseUrl, child);
    const results = [];
    for (const scenario of scenarios) {
      for (let index = 0; index < WARMUP_REQUESTS; index += 1) {
        const warmup = await requestJson(baseUrl, scenario.path);
        scenario.validate(warmup.payload);
      }
      const durations = [];
      for (let index = 0; index < SAMPLE_REQUESTS; index += 1) {
        const sample = await requestJson(baseUrl, scenario.path);
        scenario.validate(sample.payload);
        durations.push(sample.durationMs);
      }
      const p95Ms = percentile(durations, 0.95);
      results.push({
        scenario: scenario.name,
        samples: SAMPLE_REQUESTS,
        minMs: Number(Math.min(...durations).toFixed(2)),
        p50Ms: Number(percentile(durations, 0.5).toFixed(2)),
        p95Ms: Number(p95Ms.toFixed(2)),
        maxMs: Number(Math.max(...durations).toFixed(2)),
        limitMs: scenario.p95LimitMs,
        passed: p95Ms <= scenario.p95LimitMs,
      });
    }
    const passed = results.every((result) => result.passed);
    console.log(
      JSON.stringify(
        {
          status: passed ? "passed" : "failed",
          baseUrl,
          expectedRows: EXPECTED_ROWS,
          totalRequests: scenarios.length * (WARMUP_REQUESTS + SAMPLE_REQUESTS),
          results,
        },
        null,
        2,
      ),
    );
    if (!passed) process.exitCode = 1;
  } finally {
    if (child && child.exitCode === null) child.kill("SIGTERM");
    if (serverErrors.length && child?.exitCode) {
      console.error(serverErrors.join("").slice(-2_000));
    }
  }
}

const invokedPath = process.argv[1]
  ? import.meta.url === pathToFileURL(process.argv[1]).href
  : false;

if (invokedPath) await run();
