import assert from "node:assert/strict";
import test from "node:test";

import {
  estimateCapacity,
  inspectFile,
  resolveColumns,
} from "./inspect-bgg-catalog-dump.mjs";

const fixture = "tests/fixtures/bgg/bg_ranks.sample.csv";

test("streams a CSV fixture and reports validation and coverage facts", async () => {
  const result = await inspectFile(fixture);

  assert.deepEqual(result.headers, ["id", "name", "rank", "average_rating"]);
  assert.equal(result.columnMapping.id.source, "detected");
  assert.equal(result.rows, 6);
  assert.equal(result.validRows, 5);
  assert.equal(result.invalidRows, 1);
  assert.deepEqual(result.invalidReasons, { id: 1 });
  assert.equal(result.distinctIds, 4);
  assert.equal(result.duplicateRows, 1);
  assert.equal(result.duplicateIdCount, 1);
  assert.equal(result.rankedRows, 3);
  assert.equal(result.unrankedRows, 2);
  assert.equal(result.ratedRows, 4);
  assert.deepEqual(result.sampleRows[1], {
    id: 2,
    name: "Fixture, With Comma",
    rank: null,
    averageRating: 7.2,
  });
  assert.equal(result.sampleRows[4]?.name, "Multiline\nFixture");
  assert.match(result.sourceSha256, /^[a-f0-9]{64}$/);
  assert.ok(result.capacityEstimate.estimatedLightCatalogBytes > 0);
});

test("allows explicit column mappings when a real dump uses unexpected headers", () => {
  assert.deepEqual(
    resolveColumns(["objectid", "primary title", "bgg rank", "mean rating"], {
      id: "objectid",
      name: "primary title",
      rank: "bgg rank",
      rating: "mean rating",
    }),
    {
      id: { index: 0, header: "objectid", source: "explicit" },
      name: { index: 1, header: "primary title", source: "explicit" },
      rank: { index: 2, header: "bgg rank", source: "explicit" },
      rating: { index: 3, header: "mean rating", source: "explicit" },
    },
  );
});

test("detects the official dump's average rating header", () => {
  const mapping = resolveColumns([
    "id",
    "name",
    "yearpublished",
    "rank",
    "average",
  ]);

  assert.deepEqual(mapping.rating, {
    index: 4,
    header: "average",
    source: "detected",
  });
});

test("keeps the capacity estimate explicit and excludes unverified index costs", () => {
  const estimate = estimateCapacity(100_000, 32);

  assert.equal(
    estimate.estimatedLightCatalogBytes,
    estimate.estimatedHeapBytes +
      estimate.estimatedBggIdIndexBytes +
      estimate.estimatedNameIndexBytes,
  );
  assert.match(estimate.assumptions, /excludes trigram indexes/);
});
