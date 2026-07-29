const DEFAULT_BASE_URL = "https://boardgame-taste.vercel.app";
const requestTimeoutMs = 120_000;

function createTimeoutSignal() {
  return AbortSignal.timeout(requestTimeoutMs);
}

async function readJson(response) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch {
    return { status: "invalid-json" };
  }
}

async function requestJson(url, init) {
  const response = await fetch(url, {
    ...init,
    redirect: "error",
    signal: createTimeoutSignal(),
  });
  return {
    status: response.status,
    ok: response.ok,
    body: await readJson(response),
  };
}

const baseUrl = (process.env.PRODUCTION_URL ?? DEFAULT_BASE_URL).replace(
  /\/$/,
  "",
);
const healthcheckSecret = process.env.HEALTHCHECK_SECRET;
const cronSecret = process.env.CRON_SECRET;
const runMaintenance = process.env.RUN_PRODUCTION_MAINTENANCE === "1";

const result = {
  baseUrl,
  shallowHealth: await requestJson(`${baseUrl}/api/health`),
};

if (healthcheckSecret) {
  result.deepHealth = await requestJson(`${baseUrl}/api/health?deep=1`, {
    headers: { authorization: `Bearer ${healthcheckSecret}` },
  });
} else {
  result.deepHealth = {
    status: 0,
    ok: false,
    body: { status: "skipped", reason: "HEALTHCHECK_SECRET is unavailable" },
  };
}

if (runMaintenance) {
  if (cronSecret) {
    result.maintenance = await requestJson(`${baseUrl}/api/cron/bgg-refresh`, {
      headers: { authorization: `Bearer ${cronSecret}` },
    });
  } else {
    result.maintenance = {
      status: 0,
      ok: false,
      body: { status: "skipped", reason: "CRON_SECRET is unavailable" },
    };
  }
} else {
  result.maintenance = {
    status: 0,
    ok: true,
    body: {
      status: "skipped",
      reason: "Set RUN_PRODUCTION_MAINTENANCE=1 to invoke the protected cron",
    },
  };
}

console.log(JSON.stringify(result, null, 2));

if (
  !result.shallowHealth.ok ||
  !result.deepHealth.ok ||
  (runMaintenance && !result.maintenance.ok)
) {
  process.exitCode = 1;
}
