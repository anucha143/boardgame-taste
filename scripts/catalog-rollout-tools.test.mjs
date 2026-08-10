import assert from "node:assert/strict";
import test from "node:test";

import {
  evaluateLogLines,
  percentile as logPercentile,
} from "./evaluate-catalog-rollout-logs.mjs";
import {
  assertSafeTarget,
  percentile as httpPercentile,
} from "./verify-catalog-rollout-http.mjs";

function line(timestamp, event, level = "info") {
  return JSON.stringify({
    timestamp,
    level,
    message: JSON.stringify(event),
  });
}

test("calculates nearest-rank percentiles", () => {
  assert.equal(httpPercentile([3, 1, 2], 0.95), 3);
  assert.equal(logPercentile([30, 10, 20], 0.5), 20);
  assert.equal(logPercentile([], 0.95), null);
});

test("refuses canonical production targets by default", () => {
  assert.throws(
    () => assertSafeTarget("https://boardgame-taste.vercel.app"),
    /Refusing to load test production/u,
  );
  assert.doesNotThrow(() =>
    assertSafeTarget("https://protected-preview.example.test"),
  );
});

test("passes complete recent log samples within guardrails", () => {
  const lines = [];
  for (let index = 0; index < 5; index += 1) {
    lines.push(
      line(index, {
        message: "catalog.discover.completed",
        matchMode: "title-search",
        sort: "relevance",
        durationMs: 100 + index,
        hydrationScheduled: false,
      }),
      line(index + 10, {
        message: "catalog.discover.completed",
        matchMode: "browse",
        sort: "rank",
        durationMs: 200 + index,
        hydrationScheduled: false,
      }),
      line(index + 20, {
        message: "catalog.discover.completed",
        matchMode: "browse",
        sort: "name",
        durationMs: 250 + index,
        hydrationScheduled: false,
      }),
    );
  }

  const report = evaluateLogLines(lines.reverse());
  assert.equal(report.status, "passed");
  assert.deepEqual(
    report.results.map((result) => result.p95Ms),
    [104, 204, 254],
  );
});

test("fails closed for insufficient samples and error logs", () => {
  const report = evaluateLogLines([
    line(1, { message: "catalog.hydration.dead_lettered" }, "error"),
  ]);
  assert.equal(report.status, "failed");
  assert.equal(report.errorEvents, 1);
  assert.equal(report.deadLetterEvents, 1);
  assert.ok(report.results.every((result) => !result.passed));
});
