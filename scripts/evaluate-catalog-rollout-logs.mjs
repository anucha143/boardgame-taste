import process from "node:process";

const MIN_SAMPLES = Number(process.env.CATALOG_ROLLOUT_MIN_LOG_SAMPLES ?? 5);
const TITLE_P95_LIMIT_MS = Number(
  process.env.CATALOG_ROLLOUT_TITLE_P95_MS ?? 300,
);
const BROWSE_P95_LIMIT_MS = Number(
  process.env.CATALOG_ROLLOUT_BROWSE_P95_MS ?? 400,
);
const EXPECT_HYDRATION = process.env.CATALOG_ROLLOUT_EXPECT_HYDRATION;

export function percentile(values, quantile) {
  if (!values.length) return null;
  const sorted = [...values].sort((left, right) => left - right);
  return sorted[Math.ceil(sorted.length * quantile) - 1];
}

export function evaluateLogLines(lines) {
  const events = [];
  let errorEvents = 0;
  let deadLetterEvents = 0;

  for (const line of lines) {
    if (!line.trim()) continue;
    try {
      const envelope = JSON.parse(line);
      if (envelope.level === "error") errorEvents += 1;
      if (!envelope.message) continue;
      const event = JSON.parse(envelope.message);
      if (event.message === "catalog.hydration.dead_lettered") {
        deadLetterEvents += 1;
      }
      if (event.message === "catalog.discover.completed") {
        events.push({ ...event, observedAt: Number(envelope.timestamp ?? 0) });
      }
    } catch {
      // Ignore CLI progress lines and unrelated non-JSON application output.
    }
  }

  const definitions = [
    {
      scenario: "title-search",
      limitMs: TITLE_P95_LIMIT_MS,
      matches: (event) => event.matchMode === "title-search",
    },
    {
      scenario: "rank-browse",
      limitMs: BROWSE_P95_LIMIT_MS,
      matches: (event) => event.matchMode === "browse" && event.sort === "rank",
    },
    {
      scenario: "name-browse",
      limitMs: BROWSE_P95_LIMIT_MS,
      matches: (event) => event.matchMode === "browse" && event.sort === "name",
    },
  ];

  const results = definitions.map((definition) => {
    const matching = events
      .filter(definition.matches)
      .sort((left, right) => left.observedAt - right.observedAt)
      .slice(-MIN_SAMPLES);
    const durations = matching.map((event) => Number(event.durationMs));
    const p95Ms = percentile(durations, 0.95);
    const hydrationScheduledCount = matching.filter(
      (event) => event.hydrationScheduled,
    ).length;
    const hydrationExpectationPassed =
      EXPECT_HYDRATION !== "off" || hydrationScheduledCount === 0;
    return {
      scenario: definition.scenario,
      samples: durations.length,
      requiredSamples: MIN_SAMPLES,
      p95Ms,
      limitMs: definition.limitMs,
      hydrationScheduledCount,
      passed:
        durations.length >= MIN_SAMPLES &&
        p95Ms !== null &&
        p95Ms <= definition.limitMs &&
        hydrationExpectationPassed,
    };
  });

  const passed =
    results.every((result) => result.passed) &&
    errorEvents === 0 &&
    deadLetterEvents === 0;
  return {
    status: passed ? "passed" : "failed",
    discoveryEvents: events.length,
    errorEvents,
    deadLetterEvents,
    expectedHydration: EXPECT_HYDRATION ?? "not-enforced",
    results,
  };
}

async function readStdin() {
  let input = "";
  process.stdin.setEncoding("utf8");
  for await (const chunk of process.stdin) input += chunk;
  return input;
}

if (process.argv[1]?.endsWith("evaluate-catalog-rollout-logs.mjs")) {
  const report = evaluateLogLines((await readStdin()).split(/\r?\n/u));
  console.log(JSON.stringify(report, null, 2));
  if (report.status !== "passed") process.exitCode = 1;
}
