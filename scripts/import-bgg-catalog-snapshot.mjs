#!/usr/bin/env node

import { createClient } from "@supabase/supabase-js";
import { randomUUID } from "node:crypto";
import {
  closeSync,
  createReadStream,
  openSync,
  unlinkSync,
  writeSync,
} from "node:fs";
import { createInterface } from "node:readline";
import { fileURLToPath } from "node:url";
import { resolve } from "node:path";

import {
  BGG_CATALOG_DUMP_URL,
  inspectFile,
  inspectUrl,
  parseNullablePositiveInteger,
  parseNullableRating,
  parsePositiveInteger,
} from "./inspect-bgg-catalog-dump.mjs";

const IMPORTER_VERSION = "phase1-2026-08-04";
const DEFAULT_MAX_BYTES = 512 * 1024 * 1024;
const DEFAULT_BATCH_SIZE = 1_000;
const DEFAULT_MIN_ROWS = 1_000;
const DEFAULT_MAX_INVALID_RATIO = 0.01;
const DEFAULT_MAX_SHRINK_PERCENT = 10;
const DEFAULT_TEMP_PREFIX = "boardgametaste-bgg-catalog-items-";

export function normalizeCatalogName(value) {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("en-US")
    .replace(/\s+/gu, " ");
}

export function createCatalogItem(row, headers, mapping, sourceFetchedAt) {
  if (!headers || !mapping || row.length !== headers.length) return null;

  const idResult = parsePositiveInteger(row[mapping.id.index]);
  const primaryName = row[mapping.name.index]?.trim() ?? "";
  const rankResult = mapping.rank
    ? parseNullablePositiveInteger(row[mapping.rank.index])
    : { value: null, error: null };
  const ratingResult = mapping.rating
    ? parseNullableRating(row[mapping.rating.index])
    : { value: null, error: null };

  if (
    idResult.error ||
    !primaryName ||
    primaryName.length > 500 ||
    rankResult.error ||
    ratingResult.error
  ) {
    return null;
  }

  return {
    snapshot_id: null,
    bgg_id: idResult.value,
    primary_name: primaryName,
    normalized_name: normalizeCatalogName(primaryName),
    game_rank: rankResult.value,
    average_rating: ratingResult.value,
    source_fetched_at: sourceFetchedAt,
  };
}

export function validateImportReport(
  report,
  {
    minRows = DEFAULT_MIN_ROWS,
    maxInvalidRatio = DEFAULT_MAX_INVALID_RATIO,
    expectedSha256 = null,
  } = {},
) {
  if (report.validRows < minRows) {
    throw new Error(
      `Catalog snapshot has ${report.validRows} valid rows; minimum is ${minRows}.`,
    );
  }
  const invalidRatio = report.rows === 0 ? 0 : report.invalidRows / report.rows;
  if (invalidRatio > maxInvalidRatio) {
    throw new Error(
      `Catalog snapshot invalid-row ratio ${(invalidRatio * 100).toFixed(3)}% exceeds ${(maxInvalidRatio * 100).toFixed(3)}%.`,
    );
  }
  if (report.duplicateRows > 0 || report.validRows !== report.distinctIds) {
    throw new Error(
      `Catalog snapshot contains duplicate IDs (${report.duplicateRows} duplicate rows).`,
    );
  }
  if (expectedSha256 && report.sourceSha256 !== expectedSha256.toLowerCase()) {
    throw new Error(
      `Catalog snapshot SHA-256 ${report.sourceSha256} does not match the expected checksum.`,
    );
  }
  return {
    invalidRatio,
    validRows: report.validRows,
    distinctIds: report.distinctIds,
    duplicateRows: report.duplicateRows,
  };
}

function parseArgs(argv) {
  const args = {
    file: null,
    url: null,
    apply: false,
    format: "text",
    maxBytes: DEFAULT_MAX_BYTES,
    minRows: DEFAULT_MIN_ROWS,
    maxInvalidRatio: DEFAULT_MAX_INVALID_RATIO,
    maxShrinkPercent: DEFAULT_MAX_SHRINK_PERCENT,
    expectedSha256: null,
    batchSize: DEFAULT_BATCH_SIZE,
    gzip: undefined,
    columns: {},
    help: false,
  };

  for (let index = 0; index < argv.length; index += 1) {
    const argument = argv[index];
    if (argument === "--help" || argument === "-h") {
      args.help = true;
      continue;
    }
    if (argument === "--apply") {
      args.apply = true;
      continue;
    }
    const [key, inlineValue] = argument.split("=", 2);
    const value = inlineValue ?? argv[++index];
    if (key === "--file") args.file = value;
    else if (key === "--url") args.url = value;
    else if (key === "--format") args.format = value;
    else if (key === "--max-bytes") args.maxBytes = positiveNumber(value, key);
    else if (key === "--min-rows") args.minRows = positiveNumber(value, key);
    else if (key === "--batch-size")
      args.batchSize = positiveNumber(value, key);
    else if (key === "--max-shrink-percent") {
      args.maxShrinkPercent = boundedNumber(value, key, 0, 100);
    } else if (key === "--max-invalid-ratio") {
      args.maxInvalidRatio = boundedNumber(value, key, 0, 1);
    } else if (key === "--expected-sha256") args.expectedSha256 = value;
    else if (key === "--gzip") args.gzip = true;
    else if (key === "--id-column") args.columns.id = value;
    else if (key === "--name-column") args.columns.name = value;
    else if (key === "--rank-column") args.columns.rank = value;
    else if (key === "--rating-column") args.columns.rating = value;
    else throw new Error(`Unknown argument: ${argument}`);
  }

  if (!args.help && args.file && args.url) {
    throw new Error("Pass either --file or --url, not both.");
  }
  if (!args.help && !args.file && !args.url) {
    throw new Error("Pass --file PATH or --url URL.");
  }
  if (!args.help && !["text", "json"].includes(args.format)) {
    throw new Error('--format must be "text" or "json".');
  }
  return args;
}

function positiveNumber(value, key) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${key} must be a positive integer.`);
  }
  return parsed;
}

function boundedNumber(value, key, min, max) {
  const parsed = Number(value);
  if (!Number.isFinite(parsed) || parsed < min || parsed > max) {
    throw new Error(`${key} must be between ${min} and ${max}.`);
  }
  return parsed;
}

function createTempJsonlPath() {
  return resolve(
    process.env.TEMP ?? process.env.TMP ?? ".",
    `${DEFAULT_TEMP_PREFIX}${randomUUID()}.jsonl`,
  );
}

function makeRowWriter({ snapshotId, sourceFetchedAt, path }) {
  const fileDescriptor = openSync(path, "w");
  let pending = [];
  let written = 0;
  let closed = false;

  const flush = () => {
    if (pending.length === 0) return;
    writeSync(fileDescriptor, `${pending.join("\n")}\n`, null, "utf8");
    pending = [];
  };

  return {
    onRow(row, context) {
      if (context.dataRows === 0) return;
      const item = createCatalogItem(
        row,
        context.headers,
        context.mapping,
        sourceFetchedAt,
      );
      if (!item) return;
      item.snapshot_id = snapshotId;
      pending.push(JSON.stringify(item));
      written += 1;
      if (pending.length >= 500) flush();
    },
    finish() {
      if (closed) return written;
      flush();
      closeSync(fileDescriptor);
      closed = true;
      return written;
    },
  };
}

async function insertBatches(admin, snapshot, jsonlPath, batchSize) {
  const input = createReadStream(jsonlPath, { encoding: "utf8" });
  const lines = createInterface({ input, crlfDelay: Infinity });
  let batch = [];
  let inserted = 0;

  const flush = async () => {
    if (batch.length === 0) return;
    await upsertCatalogBatchWithRetry(admin, batch);
    inserted += batch.length;
    batch = [];
  };

  try {
    for await (const line of lines) {
      if (!line.trim()) continue;
      batch.push(JSON.parse(line));
      if (batch.length >= batchSize) await flush();
    }
    await flush();
  } finally {
    lines.close();
    input.destroy();
  }

  const countResult = await admin
    .from("bgg_catalog_items")
    .select("bgg_id", { count: "exact", head: true })
    .eq("snapshot_id", snapshot.id);
  if (countResult.error) {
    throw new Error(
      `count imported catalog items: ${countResult.error.message}`,
    );
  }
  const persisted = countResult.count ?? 0;
  if (inserted !== snapshot.valid_row_count || persisted !== inserted) {
    throw new Error(
      `inserted ${inserted} catalog items, persisted ${persisted}, expected ${snapshot.valid_row_count}.`,
    );
  }
  return inserted;
}

function isTransientBatchError(error) {
  const message = error instanceof Error ? error.message : String(error);
  return /fetch failed|network|timed?\s*out|econnreset|socket|502|503|504|und_err/i.test(
    message,
  );
}

async function upsertCatalogBatchWithRetry(
  admin,
  batch,
  {
    maxAttempts = 5,
    wait = (milliseconds) =>
      new Promise((resolve) => setTimeout(resolve, milliseconds)),
  } = {},
) {
  let lastError = null;
  for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
    try {
      const result = await admin.from("bgg_catalog_items").upsert(batch, {
        onConflict: "snapshot_id,bgg_id",
        ignoreDuplicates: true,
      });
      if (!result.error) return;
      lastError = new Error(result.error.message);
    } catch (error) {
      lastError = error;
    }
    if (attempt === maxAttempts || !isTransientBatchError(lastError)) break;
    await wait(Math.min(4_000, 250 * 2 ** (attempt - 1)));
  }
  const message =
    lastError instanceof Error ? lastError.message : String(lastError);
  throw new Error(`insert catalog batch: ${message}`);
}

async function applySnapshot({
  args,
  report,
  snapshotId,
  jsonlPath,
  sourceFetchedAt,
  importStartedAt,
  adminClient = null,
}) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!adminClient && (!url || !serviceRole)) {
    throw new Error(
      "--apply requires NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY.",
    );
  }

  const admin =
    adminClient ??
    createClient(url, serviceRole, {
      auth: { autoRefreshToken: false, persistSession: false },
    });
  const existingActive = await admin
    .from("bgg_catalog_snapshots")
    .select("id, valid_row_count")
    .eq("source_sha256", report.sourceSha256)
    .eq("status", "active")
    .maybeSingle();
  if (existingActive.error) {
    throw new Error(
      `check existing catalog snapshot: ${existingActive.error.message}`,
    );
  }
  if (existingActive.data) {
    return {
      inserted: 0,
      status: "already-active",
      snapshotId: existingActive.data.id,
      activeSnapshotId: existingActive.data.id,
      importDurationMs: Math.round(performance.now() - importStartedAt),
    };
  }
  const snapshot = {
    id: snapshotId,
    source_url: report.source.startsWith("http")
      ? report.source
      : BGG_CATALOG_DUMP_URL,
    importer_version: IMPORTER_VERSION,
    source_fetched_at: sourceFetchedAt,
    status: "staging",
    source_bytes: report.sourceBytes,
    csv_bytes: report.csvBytes,
    source_sha256: report.sourceSha256,
    row_count: report.rows,
    valid_row_count: report.validRows,
    invalid_row_count: report.invalidRows,
    distinct_id_count: report.distinctIds,
    duplicate_row_count: report.duplicateRows,
    ranked_row_count: report.rankedRows,
    unranked_row_count: report.unrankedRows,
    rated_row_count: report.ratedRows,
  };

  const created = await admin.from("bgg_catalog_snapshots").insert(snapshot);
  if (created.error) {
    throw new Error(`create catalog snapshot: ${created.error.message}`);
  }

  try {
    const inserted = await insertBatches(
      admin,
      snapshot,
      jsonlPath,
      args.batchSize,
    );
    const importedAt = new Date().toISOString();
    const importDurationMs = Math.round(performance.now() - importStartedAt);
    const markedImported = await admin
      .from("bgg_catalog_snapshots")
      .update({
        imported_at: importedAt,
        import_duration_ms: importDurationMs,
        updated_at: importedAt,
      })
      .eq("id", snapshotId)
      .eq("status", "staging");
    if (markedImported.error) {
      throw new Error(
        `mark catalog snapshot imported: ${markedImported.error.message}`,
      );
    }

    const activated = await admin.rpc("activate_bgg_catalog_snapshot", {
      p_snapshot_id: snapshotId,
      p_max_shrink_percent: args.maxShrinkPercent,
    });
    if (activated.error) {
      throw new Error(`activate catalog snapshot: ${activated.error.message}`);
    }
    const finalSnapshot = await admin
      .from("bgg_catalog_snapshots")
      .select("status")
      .eq("id", snapshotId)
      .single();
    if (finalSnapshot.error) {
      throw new Error(
        `read activated catalog snapshot: ${finalSnapshot.error.message}`,
      );
    }
    if (finalSnapshot.data.status === "active") {
      return {
        inserted,
        status: "active",
        snapshotId,
        activeSnapshotId: snapshotId,
        importDurationMs,
      };
    }
    const currentActive = await admin
      .from("bgg_catalog_snapshots")
      .select("id")
      .eq("status", "active")
      .maybeSingle();
    if (currentActive.error || !currentActive.data) {
      throw new Error(
        `read current active catalog snapshot: ${currentActive.error?.message ?? "none found"}`,
      );
    }
    return {
      inserted,
      status: "already-active",
      snapshotId,
      activeSnapshotId: currentActive.data.id,
      importDurationMs,
    };
  } catch (error) {
    const failedAt = new Date().toISOString();
    await admin
      .from("bgg_catalog_snapshots")
      .update({
        status: "failed",
        imported_at: failedAt,
        failure_code:
          error instanceof Error ? error.message.slice(0, 200) : "unknown",
        updated_at: failedAt,
      })
      .eq("id", snapshotId)
      .eq("status", "staging");
    throw error;
  }
}

function printHelp() {
  console.log(`Usage:
  node scripts/import-bgg-catalog-snapshot.mjs --file PATH [options]
  node scripts/import-bgg-catalog-snapshot.mjs --url URL [options]

Default mode is a dry-run. --apply is the only mode that writes Supabase.

Options:
  --apply                  Insert staging rows and atomically activate via RPC
  --format text|json        Output format; default text
  --max-bytes N             Source-byte safety limit
  --min-rows N              Minimum valid rows; default 1000
  --max-invalid-ratio N     Maximum invalid ratio 0..1; default 0.01
  --max-shrink-percent N    Allowed shrink from active snapshot; default 10
  --batch-size N            Supabase insert batch size; default 1000
  --expected-sha256 HASH    Require an exact source checksum
  --gzip                    Decompress gzip input
  --id-column NAME          Explicit ID header
  --name-column NAME        Explicit primary-name header
  --rank-column NAME        Explicit rank header
  --rating-column NAME      Explicit average-rating header
`);
}

export async function runImport(
  argv = process.argv.slice(2),
  { adminClient = null } = {},
) {
  const args = parseArgs(argv);
  if (args.help) {
    printHelp();
    return null;
  }
  if (args.apply && process.env.CATALOG_DUMP_IMPORT !== "on") {
    throw new Error(
      "--apply requires the server-only CATALOG_DUMP_IMPORT=on rollout flag.",
    );
  }

  const snapshotId = randomUUID();
  const sourceFetchedAt = new Date().toISOString();
  const jsonlPath = createTempJsonlPath();
  const writer = makeRowWriter({
    snapshotId,
    sourceFetchedAt,
    path: jsonlPath,
  });
  const importStartedAt = performance.now();

  try {
    const inspectOptions = {
      columns: args.columns,
      maxBytes: args.maxBytes,
      gzip: args.gzip,
      onRow: writer.onRow,
    };
    const report = args.file
      ? await inspectFile(args.file, inspectOptions)
      : await inspectUrl(args.url, inspectOptions);
    const validation = validateImportReport(report, {
      minRows: args.minRows,
      maxInvalidRatio: args.maxInvalidRatio,
      expectedSha256: args.expectedSha256,
    });
    const written = writer.finish();
    if (written !== report.validRows) {
      throw new Error(
        `streamed ${written} valid catalog items but inspector counted ${report.validRows}.`,
      );
    }

    const importDurationMs = Math.round(performance.now() - importStartedAt);
    const output = {
      mode: args.apply ? "apply" : "dry-run",
      snapshotId,
      importerVersion: IMPORTER_VERSION,
      sourceFetchedAt,
      source: report.source,
      sourceBytes: report.sourceBytes,
      csvBytes: report.csvBytes,
      sourceSha256: report.sourceSha256,
      importDurationMs,
      headers: report.headers,
      columnMapping: report.columnMapping,
      rows: report.rows,
      validRows: report.validRows,
      invalidRows: report.invalidRows,
      distinctIds: report.distinctIds,
      duplicateRows: report.duplicateRows,
      rankedRows: report.rankedRows,
      unrankedRows: report.unrankedRows,
      ratedRows: report.ratedRows,
      validation,
    };

    if (args.apply) {
      output.applyResult = await applySnapshot({
        args,
        report,
        snapshotId,
        jsonlPath,
        sourceFetchedAt,
        importStartedAt,
        adminClient,
      });
      output.snapshotId = output.applyResult.snapshotId;
      output.importDurationMs = output.applyResult.importDurationMs;
    } else {
      output.nextStep =
        "Review this plan, then rerun with --apply only in an authorized server-side environment.";
    }

    if (args.format === "json") console.log(JSON.stringify(output, null, 2));
    else {
      console.log("BGG catalog snapshot import plan");
      console.log(`Mode: ${output.mode}`);
      console.log(`Rows: ${output.validRows} valid / ${output.rows} total`);
      console.log(`Duplicates: ${output.duplicateRows}`);
      console.log(`SHA-256: ${output.sourceSha256}`);
      console.log(`Snapshot: ${output.snapshotId}`);
      console.log(output.nextStep ?? `Result: ${output.applyResult.status}`);
    }
    return output;
  } finally {
    try {
      writer.finish();
    } catch {
      // The error that caused the import is more useful than cleanup noise.
    }
    try {
      unlinkSync(jsonlPath);
    } catch {
      // The temporary staging file may already be gone.
    }
  }
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  runImport().catch((error) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`Catalog snapshot import failed: ${message}`);
    process.exitCode = 2;
  });
}
