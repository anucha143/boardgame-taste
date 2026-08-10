import assert from "node:assert/strict";
import {
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import test from "node:test";
import { tmpdir } from "node:os";
import { join } from "node:path";

import {
  createCatalogItem,
  normalizeCatalogName,
  runImport,
  validateImportReport,
} from "./import-bgg-catalog-snapshot.mjs";

const goldenNames = JSON.parse(
  readFileSync(
    new URL("../tests/fixtures/catalog-name.golden.json", import.meta.url),
    "utf8",
  ),
);

const headers = ["id", "name", "yearpublished", "rank", "average"];
const mapping = {
  id: { index: 0, header: "id", source: "detected" },
  name: { index: 1, header: "name", source: "detected" },
  rank: { index: 3, header: "rank", source: "detected" },
  rating: { index: 4, header: "average", source: "detected" },
};
async function withIsolatedTemp(callback) {
  const directory = mkdtempSync(join(tmpdir(), "boardgametaste-import-test-"));
  const previousTemp = process.env.TEMP;
  process.env.TEMP = directory;
  try {
    return await callback(directory);
  } finally {
    if (previousTemp === undefined) delete process.env.TEMP;
    else process.env.TEMP = previousTemp;
    rmSync(directory, { recursive: true, force: true });
  }
}

async function withCatalogImportEnabled(callback) {
  const previousFlag = process.env.CATALOG_DUMP_IMPORT;
  process.env.CATALOG_DUMP_IMPORT = "on";
  try {
    return await callback();
  } finally {
    if (previousFlag === undefined) delete process.env.CATALOG_DUMP_IMPORT;
    else process.env.CATALOG_DUMP_IMPORT = previousFlag;
  }
}

function assertNoTemporaryJsonl(directory) {
  assert.deepEqual(
    readdirSync(directory).filter((entry) => entry.endsWith(".jsonl")),
    [],
  );
}

function makeQuery(result) {
  const query = {
    eq() {
      return query;
    },
    maybeSingle() {
      return Promise.resolve(result);
    },
    single() {
      return Promise.resolve(result);
    },
    then(onFulfilled, onRejected) {
      return Promise.resolve(result).then(onFulfilled, onRejected);
    },
  };
  return query;
}

function makeAdmin({
  batchError = null,
  transientBatchFailures = 0,
  activationError = null,
} = {}) {
  const updates = [];
  let batchCalls = 0;
  let itemRows = 0;
  const admin = {
    updates,
    get batchCalls() {
      return batchCalls;
    },
    from(table) {
      if (table === "bgg_catalog_snapshots") {
        return {
          select(columns) {
            return makeQuery({
              data: columns === "status" ? { status: "active" } : null,
              error: null,
            });
          },
          insert() {
            return Promise.resolve({ error: null });
          },
          update(payload) {
            updates.push(payload);
            return makeQuery({ data: null, error: null });
          },
        };
      }
      if (table === "bgg_catalog_items") {
        return {
          upsert(rows) {
            batchCalls += 1;
            if (batchCalls <= transientBatchFailures) {
              return Promise.resolve({
                error: { message: "TypeError: fetch failed" },
              });
            }
            if (!batchError) itemRows += rows.length;
            return Promise.resolve({
              error: batchError ? { message: batchError } : null,
            });
          },
          select() {
            return {
              eq() {
                return Promise.resolve({
                  count: itemRows,
                  data: null,
                  error: null,
                });
              },
            };
          },
        };
      }
      throw new Error(`unexpected fake table: ${table}`);
    },
    rpc() {
      return Promise.resolve({
        error: activationError ? { message: activationError } : null,
      });
    },
  };
  return admin;
}

test("maps an official-shaped row into a lightweight snapshot item", () => {
  assert.deepEqual(
    createCatalogItem(
      ["224517", " Brass:  Birmingham ", "2018", "1", "8.56067"],
      headers,
      mapping,
      "2026-08-04T00:00:00.000Z",
    ),
    {
      snapshot_id: null,
      bgg_id: 224517,
      primary_name: "Brass:  Birmingham",
      normalized_name: "brass: birmingham",
      game_rank: 1,
      average_rating: 8.56067,
      source_fetched_at: "2026-08-04T00:00:00.000Z",
    },
  );
  assert.equal(normalizeCatalogName("Dune:\u00a0Imperium"), "dune: imperium");
});

test("keeps unranked and unrated values nullable", () => {
  const item = createCatalogItem(
    ["2", "Unranked", "", "N/A", ""],
    headers,
    mapping,
    "2026-08-04T00:00:00.000Z",
  );
  assert.equal(item?.game_rank, null);
  assert.equal(item?.average_rating, null);
});

test("matches the shared catalog-name golden fixtures", () => {
  for (const { input, expected } of goldenNames) {
    assert.equal(normalizeCatalogName(input), expected);
  }
});

test("rejects a report with duplicate IDs or excessive invalid rows", () => {
  const base = {
    rows: 100,
    validRows: 100,
    distinctIds: 100,
    duplicateRows: 0,
    invalidRows: 0,
    sourceSha256: "a".repeat(64),
  };
  assert.doesNotThrow(() => validateImportReport(base, { minRows: 1 }));
  assert.throws(() =>
    validateImportReport({ ...base, distinctIds: 99, duplicateRows: 1 }),
  );
  assert.throws(() =>
    validateImportReport(
      { ...base, invalidRows: 2 },
      { maxInvalidRatio: 0.01 },
    ),
  );
});

test("removes the temporary JSONL file after a parse failure", async () => {
  await withIsolatedTemp(async (directory) => {
    const invalidPath = join(directory, "invalid.csv");
    writeFileSync(invalidPath, 'id,name\n1,"unterminated\n', "utf8");

    await assert.rejects(runImport(["--file", invalidPath, "--min-rows", "1"]));
    assertNoTemporaryJsonl(directory);
  });
});

test("marks a partial batch upload as failed and cleans up temporary data", async () => {
  const admin = makeAdmin({ batchError: "simulated batch upload failure" });

  await withCatalogImportEnabled(() =>
    withIsolatedTemp(async (directory) => {
      const validPath = join(directory, "valid.csv");
      writeFileSync(
        validPath,
        "id,name,rank,average\n1,Alpha,1,8.5\n2,Beta,,7.5\n",
        "utf8",
      );
      await assert.rejects(
        runImport(
          [
            "--file",
            validPath,
            "--apply",
            "--min-rows",
            "1",
            "--max-invalid-ratio",
            "1",
            "--batch-size",
            "1",
          ],
          { adminClient: admin },
        ),
        /simulated batch upload failure/,
      );
      assert.equal(
        admin.updates.some((payload) => payload.status === "failed"),
        true,
      );
      assertNoTemporaryJsonl(directory);
    }),
  );
});

test("retries transient batch failures with idempotent upserts", async () => {
  const admin = makeAdmin({ transientBatchFailures: 2 });

  await withCatalogImportEnabled(() =>
    withIsolatedTemp(async (directory) => {
      const validPath = join(directory, "valid.csv");
      writeFileSync(
        validPath,
        "id,name,rank,average\n1,Alpha,1,8.5\n2,Beta,,7.5\n",
        "utf8",
      );
      const report = await runImport(
        [
          "--file",
          validPath,
          "--apply",
          "--min-rows",
          "1",
          "--max-invalid-ratio",
          "1",
          "--batch-size",
          "1",
          "--format",
          "json",
        ],
        { adminClient: admin },
      );
      assert.equal(report.applyResult.status, "active");
      assert.equal(report.applyResult.inserted, 2);
      assert.equal(admin.batchCalls, 4);
      assertNoTemporaryJsonl(directory);
    }),
  );
});

test("marks an activation failure as failed and cleans up temporary data", async () => {
  const admin = makeAdmin({ activationError: "simulated activation failure" });

  await withCatalogImportEnabled(() =>
    withIsolatedTemp(async (directory) => {
      const validPath = join(directory, "valid.csv");
      writeFileSync(
        validPath,
        "id,name,rank,average\n1,Alpha,1,8.5\n2,Beta,,7.5\n",
        "utf8",
      );
      await assert.rejects(
        runImport(
          [
            "--file",
            validPath,
            "--apply",
            "--min-rows",
            "1",
            "--max-invalid-ratio",
            "1",
          ],
          { adminClient: admin },
        ),
        /simulated activation failure/,
      );
      assert.equal(
        admin.updates.some((payload) => payload.status === "failed"),
        true,
      );
      assertNoTemporaryJsonl(directory);
    }),
  );
});

test("blocks apply mode while the catalog dump rollout flag is off", async () => {
  await withIsolatedTemp(async (directory) => {
    const validPath = join(directory, "valid.csv");
    writeFileSync(validPath, "id,name\n1,Alpha\n", "utf8");
    const previousFlag = process.env.CATALOG_DUMP_IMPORT;
    process.env.CATALOG_DUMP_IMPORT = "off";
    try {
      await assert.rejects(
        runImport(["--file", validPath, "--apply", "--min-rows", "1"]),
        /CATALOG_DUMP_IMPORT=on/,
      );
    } finally {
      if (previousFlag === undefined) delete process.env.CATALOG_DUMP_IMPORT;
      else process.env.CATALOG_DUMP_IMPORT = previousFlag;
    }
    assertNoTemporaryJsonl(directory);
  });
});
