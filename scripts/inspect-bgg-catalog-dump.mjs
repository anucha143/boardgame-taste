#!/usr/bin/env node

import { createHash } from "node:crypto";
import { createReadStream } from "node:fs";
import { resolve } from "node:path";
import { StringDecoder } from "node:string_decoder";
import { Transform, Writable, Readable } from "node:stream";
import { pipeline } from "node:stream/promises";
import { fileURLToPath } from "node:url";
import { createGunzip } from "node:zlib";

export const BGG_CATALOG_DUMP_URL =
  "https://boardgamegeek.com/data_dumps/bg_ranks";

const DEFAULT_MAX_BYTES = 512 * 1024 * 1024;
const DEFAULT_SAMPLE_ROWS = 5;
const DEFAULT_PROJECTED_ROWS = null;

const COLUMN_ALIASES = {
  id: ["id", "bgg_id", "game_id", "object_id"],
  name: ["name", "primary_name", "title", "game_name"],
  rank: ["rank", "game_rank", "boardgame_rank"],
  rating: [
    "average_rating",
    "average_rating_10",
    "bgg_rating",
    "rating",
    "average",
  ],
};

export class DumpInspectionError extends Error {}

class MeasuredStream extends Transform {
  constructor({ maxBytes = Infinity, hash = false } = {}) {
    super();
    this.maxBytes = maxBytes;
    this.bytes = 0;
    this.hash = hash ? createHash("sha256") : null;
  }

  _transform(chunk, _encoding, callback) {
    this.bytes += chunk.byteLength;
    if (this.bytes > this.maxBytes) {
      callback(
        new DumpInspectionError(
          `Input exceeds the ${this.maxBytes} byte safety limit.`,
        ),
      );
      return;
    }
    this.hash?.update(chunk);
    this.push(chunk);
    callback();
  }

  digest() {
    return this.hash?.digest("hex") ?? null;
  }
}

/**
 * Small RFC 4180-compatible streaming CSV sink. It deliberately does not
 * retain the dump: rows are handed to the inspector one at a time.
 */
class CsvRowSink extends Writable {
  constructor(onRow) {
    super();
    this.onRow = onRow;
    this.decoder = new StringDecoder("utf8");
    this.field = "";
    this.row = [];
    this.inQuotes = false;
    this.skipLf = false;
  }

  _write(chunk, _encoding, callback) {
    try {
      this.consume(this.decoder.write(chunk));
      callback();
    } catch (error) {
      callback(error);
    }
  }

  _final(callback) {
    try {
      this.consume(this.decoder.end());
      if (this.inQuotes) {
        throw new DumpInspectionError("CSV ended inside a quoted field.");
      }
      if (this.field.length > 0 || this.row.length > 0) {
        this.finishRow();
      }
      callback();
    } catch (error) {
      callback(error);
    }
  }

  consume(text) {
    for (let index = 0; index < text.length; index += 1) {
      const character = text[index];

      if (this.skipLf) {
        this.skipLf = false;
        if (character === "\n") continue;
      }

      if (this.inQuotes) {
        if (character === '"') {
          if (text[index + 1] === '"') {
            this.field += '"';
            index += 1;
          } else {
            this.inQuotes = false;
          }
        } else {
          this.field += character;
        }
        continue;
      }

      if (character === '"' && this.field.length === 0) {
        this.inQuotes = true;
      } else if (character === ",") {
        this.finishField();
      } else if (character === "\r" || character === "\n") {
        this.finishField();
        this.finishRow();
        if (character === "\r") this.skipLf = true;
      } else {
        this.field += character;
      }
    }
  }

  finishField() {
    this.row.push(this.field);
    this.field = "";
  }

  finishRow() {
    this.onRow(this.row);
    this.row = [];
  }
}

class InspectionAccumulator {
  constructor({ columns = {}, sampleRows = DEFAULT_SAMPLE_ROWS } = {}) {
    this.requestedColumns = columns;
    this.sampleRowsLimit = sampleRows;
    this.headers = null;
    this.mapping = null;
    this.rows = 0;
    this.validRows = 0;
    this.invalidRows = 0;
    this.invalidReasons = new Map();
    this.seenIds = new Set();
    this.duplicateRows = 0;
    this.duplicateIds = new Set();
    this.rankedRows = 0;
    this.unrankedRows = 0;
    this.ratedRows = 0;
    this.nameBytes = 0;
    this.idMin = null;
    this.idMax = null;
    this.sampleRows = [];
  }

  add(row) {
    if (this.headers === null) {
      this.headers = row.map((value) => value.replace(/^\uFEFF/, ""));
      if (
        this.headers.length === 0 ||
        this.headers.every((value) => !value.trim())
      ) {
        throw new DumpInspectionError("CSV header row is empty.");
      }
      this.mapping = resolveColumns(this.headers, this.requestedColumns);
      return;
    }

    this.rows += 1;
    if (row.length !== this.headers.length) {
      this.invalidate("column_count");
      return;
    }

    const idResult = parsePositiveInteger(row[this.mapping.id.index]);
    const name = row[this.mapping.name.index]?.trim() ?? "";
    const rankResult = this.mapping.rank
      ? parseNullablePositiveInteger(row[this.mapping.rank.index])
      : { value: null, error: null };
    const ratingResult = this.mapping.rating
      ? parseNullableRating(row[this.mapping.rating.index])
      : { value: null, error: null };

    const errors = [];
    if (idResult.error) errors.push("id");
    if (!name) errors.push("name");
    if (rankResult.error) errors.push("rank");
    if (ratingResult.error) errors.push("rating");
    if (errors.length > 0) {
      this.invalidRows += 1;
      errors.forEach((reason) => this.recordInvalidReason(reason));
      return;
    }

    const id = idResult.value;
    if (this.seenIds.has(id)) {
      this.duplicateRows += 1;
      this.duplicateIds.add(id);
    }
    this.seenIds.add(id);
    this.validRows += 1;
    this.nameBytes += Buffer.byteLength(name, "utf8");
    this.idMin = this.idMin === null ? id : Math.min(this.idMin, id);
    this.idMax = this.idMax === null ? id : Math.max(this.idMax, id);
    if (rankResult.value === null) this.unrankedRows += 1;
    else this.rankedRows += 1;
    if (ratingResult.value !== null) this.ratedRows += 1;

    if (this.sampleRows.length < this.sampleRowsLimit) {
      this.sampleRows.push({
        id,
        name,
        rank: rankResult.value,
        averageRating: ratingResult.value,
      });
    }
  }

  invalidate(reason) {
    this.invalidRows += 1;
    this.recordInvalidReason(reason);
  }

  recordInvalidReason(reason) {
    this.invalidReasons.set(reason, (this.invalidReasons.get(reason) ?? 0) + 1);
  }

  result({
    source,
    contentType,
    sourceBytes,
    sourceSha256,
    csvBytes,
    durationMs,
  }) {
    if (!this.headers || !this.mapping) {
      throw new DumpInspectionError("CSV contains no header row.");
    }
    const averageNameBytes =
      this.validRows === 0 ? 0 : this.nameBytes / this.validRows;
    return {
      source,
      contentType: contentType ?? null,
      sourceBytes,
      sourceSha256,
      csvBytes,
      durationMs,
      headers: this.headers,
      columnMapping: this.mapping,
      rows: this.rows,
      validRows: this.validRows,
      invalidRows: this.invalidRows,
      invalidReasons: Object.fromEntries(this.invalidReasons),
      distinctIds: this.seenIds.size,
      duplicateRows: this.duplicateRows,
      duplicateIdCount: this.duplicateIds.size,
      rankedRows: this.rankedRows,
      unrankedRows: this.unrankedRows,
      ratedRows: this.ratedRows,
      idMin: this.idMin,
      idMax: this.idMax,
      averageNameBytes: Number(averageNameBytes.toFixed(2)),
      sampleRows: this.sampleRows,
      capacityEstimate: estimateCapacity(this.validRows, averageNameBytes),
    };
  }
}

function normalizeHeader(value) {
  return value
    .replace(/^\uFEFF/, "")
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_+|_+$/g, "");
}

function resolveColumnIndex(headers, requested, aliases, required, kind) {
  if (requested) {
    const requestedNormalized = normalizeHeader(requested);
    const requestedIndex = headers.findIndex(
      (header) =>
        header === requested || normalizeHeader(header) === requestedNormalized,
    );
    if (requestedIndex < 0) {
      throw new DumpInspectionError(
        `Requested ${kind} column "${requested}" was not found. Headers: ${headers.join(", ")}`,
      );
    }
    return {
      index: requestedIndex,
      header: headers[requestedIndex],
      source: "explicit",
    };
  }

  const matches = headers
    .map((header, index) => ({ header, index }))
    .filter(({ header }) => aliases.includes(normalizeHeader(header)));
  if (matches.length === 1) {
    return { ...matches[0], source: "detected" };
  }
  if (matches.length > 1) {
    throw new DumpInspectionError(
      `Multiple possible ${kind} columns were found: ${matches
        .map((match) => match.header)
        .join(", ")}. Pass --${kind}-column explicitly.`,
    );
  }
  if (required) {
    throw new DumpInspectionError(
      `Could not detect the required ${kind} column. Headers: ${headers.join(", ")}. Pass --${kind}-column explicitly.`,
    );
  }
  return null;
}

export function resolveColumns(headers, requested = {}) {
  const id = resolveColumnIndex(
    headers,
    requested.id,
    COLUMN_ALIASES.id,
    true,
    "id",
  );
  const name = resolveColumnIndex(
    headers,
    requested.name,
    COLUMN_ALIASES.name,
    true,
    "name",
  );
  const rank = resolveColumnIndex(
    headers,
    requested.rank,
    COLUMN_ALIASES.rank,
    false,
    "rank",
  );
  const rating = resolveColumnIndex(
    headers,
    requested.rating,
    COLUMN_ALIASES.rating,
    false,
    "rating",
  );
  return { id, name, rank, rating };
}

export function parsePositiveInteger(value) {
  const normalized = value?.trim() ?? "";
  if (/^[1-9]\d*$/.test(normalized)) {
    const parsed = Number(normalized);
    if (Number.isSafeInteger(parsed)) return { value: parsed, error: null };
  }
  return { value: null, error: "invalid" };
}

export function parseNullablePositiveInteger(value) {
  const normalized = value?.trim().toLowerCase() ?? "";
  if (
    normalized === "" ||
    normalized === "0" ||
    normalized === "-" ||
    normalized === "n/a" ||
    normalized === "na" ||
    normalized === "not ranked"
  ) {
    return { value: null, error: null };
  }
  return parsePositiveInteger(normalized);
}

export function parseNullableRating(value) {
  const normalized = value?.trim() ?? "";
  if (normalized === "" || normalized.toLowerCase() === "n/a") {
    return { value: null, error: null };
  }
  const parsed = Number(normalized);
  if (Number.isFinite(parsed) && parsed >= 0 && parsed <= 10) {
    return { value: parsed, error: null };
  }
  return { value: null, error: "invalid" };
}

export function estimateCapacity(validRows, averageNameBytes) {
  if (validRows <= 0) {
    return {
      validRows,
      averageNameBytes: 0,
      estimatedHeapBytes: 0,
      estimatedBggIdIndexBytes: 0,
      estimatedNameIndexBytes: 0,
      estimatedLightCatalogBytes: 0,
      assumptions:
        "Rough planning estimate only; no PostgreSQL capacity claim can be made without a real dump.",
    };
  }

  // This is intentionally conservative and explicit rather than pretending to
  // predict PostgreSQL page/TOAST behavior. It covers the proposed lightweight
  // row (id, name, nullable rank/rating, snapshot metadata) plus two B-tree
  // indexes, with modest page/index overhead. Trigram indexes are excluded.
  const heapBytesPerRow = averageNameBytes + 64;
  const bggIdIndexBytesPerRow = 40;
  const nameIndexBytesPerRow = averageNameBytes + 48;
  const estimatedHeapBytes = Math.ceil(validRows * heapBytesPerRow * 1.25);
  const estimatedBggIdIndexBytes = Math.ceil(
    validRows * bggIdIndexBytesPerRow * 1.2,
  );
  const estimatedNameIndexBytes = Math.ceil(
    validRows * nameIndexBytesPerRow * 1.2,
  );
  return {
    validRows,
    averageNameBytes: Number(averageNameBytes.toFixed(2)),
    estimatedHeapBytes,
    estimatedBggIdIndexBytes,
    estimatedNameIndexBytes,
    estimatedLightCatalogBytes:
      estimatedHeapBytes + estimatedBggIdIndexBytes + estimatedNameIndexBytes,
    assumptions:
      "Rough planning estimate: row=average UTF-8 name + 64 bytes; B-tree id=40 bytes/row; B-tree normalized-name=average UTF-8 name + 48 bytes/row; 25% heap and 20% index overhead; excludes trigram indexes, TOAST, replicas, WAL, and Supabase overhead.",
  };
}

export async function inspectStream(
  input,
  {
    source,
    contentType = null,
    columns = {},
    maxBytes = DEFAULT_MAX_BYTES,
    gzip = false,
    sampleRows = DEFAULT_SAMPLE_ROWS,
    onRow,
  },
) {
  const startedAt = performance.now();
  const rawMeter = new MeasuredStream({ maxBytes, hash: true });
  const csvMeter = new MeasuredStream();
  const accumulator = new InspectionAccumulator({ columns, sampleRows });
  const parser = new CsvRowSink((row) => {
    accumulator.add(row);
    onRow?.(row, {
      headers: accumulator.headers,
      mapping: accumulator.mapping,
      dataRows: accumulator.rows,
    });
  });
  const stages = [input, rawMeter];
  if (gzip) stages.push(createGunzip());
  stages.push(csvMeter, parser);
  await pipeline(...stages);
  return accumulator.result({
    source,
    contentType,
    sourceBytes: rawMeter.bytes,
    sourceSha256: rawMeter.digest(),
    csvBytes: csvMeter.bytes,
    durationMs: Math.round(performance.now() - startedAt),
  });
}

export function inspectFile(filePath, options = {}) {
  const absolutePath = resolve(filePath);
  return inspectStream(createReadStream(absolutePath), {
    ...options,
    source: options.source ?? absolutePath,
    gzip: options.gzip ?? /\.gz$/i.test(absolutePath),
  });
}

export async function inspectUrl(
  url = BGG_CATALOG_DUMP_URL,
  { token = process.env.BGG_APPLICATION_TOKEN, ...options } = {},
) {
  if (!token) {
    throw new DumpInspectionError(
      "BGG_APPLICATION_TOKEN is not set; refusing to request the official dump without server-side authorization.",
    );
  }
  const response = await fetch(url, {
    headers: {
      accept:
        "text/csv, application/gzip;q=0.9, application/octet-stream;q=0.8",
      authorization: `Bearer ${token}`,
    },
    redirect: "error",
    signal: AbortSignal.timeout(options.timeoutMs ?? 120_000),
  });
  if (!response.ok) {
    throw new DumpInspectionError(
      `BGG dump request returned HTTP ${response.status}.`,
    );
  }
  if (!response.body) {
    throw new DumpInspectionError("BGG dump response did not contain a body.");
  }
  const contentLength = response.headers.get("content-length");
  if (
    contentLength !== null &&
    Number.isFinite(Number(contentLength)) &&
    Number(contentLength) > (options.maxBytes ?? DEFAULT_MAX_BYTES)
  ) {
    throw new DumpInspectionError(
      `BGG dump declares ${contentLength} bytes, above the configured safety limit.`,
    );
  }
  const contentType = response.headers.get("content-type");
  return inspectStream(Readable.fromWeb(response.body), {
    ...options,
    source: url,
    contentType,
    gzip:
      options.gzip ??
      (/gzip|application\/x-gzip/i.test(contentType ?? "") ||
        /\.gz(?:\?|$)/i.test(url)),
  });
}

function parseArgs(argv) {
  const args = {
    file: null,
    url: null,
    format: "text",
    maxBytes: DEFAULT_MAX_BYTES,
    projectRows: DEFAULT_PROJECTED_ROWS,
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
    const [key, inlineValue] = argument.split("=", 2);
    const value = inlineValue ?? argv[++index];
    if (key === "--file") args.file = value;
    else if (key === "--url") args.url = value;
    else if (key === "--format") args.format = value;
    else if (key === "--max-bytes")
      args.maxBytes = parsePositiveCliNumber(value, key);
    else if (key === "--project-rows")
      args.projectRows = parsePositiveCliNumber(value, key);
    else if (key === "--gzip") args.gzip = true;
    else if (key === "--id-column") args.columns.id = value;
    else if (key === "--name-column") args.columns.name = value;
    else if (key === "--rank-column") args.columns.rank = value;
    else if (key === "--rating-column") args.columns.rating = value;
    else throw new DumpInspectionError(`Unknown argument: ${argument}`);
  }
  if (!args.help && args.file && args.url) {
    throw new DumpInspectionError("Pass either --file or --url, not both.");
  }
  if (!args.help && !["text", "json"].includes(args.format)) {
    throw new DumpInspectionError('--format must be "text" or "json".');
  }
  return args;
}

function parsePositiveCliNumber(value, key) {
  const parsed = Number(value);
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new DumpInspectionError(`${key} must be a positive integer.`);
  }
  return parsed;
}

function formatBytes(bytes) {
  if (bytes < 1024) return `${bytes} B`;
  const units = ["KiB", "MiB", "GiB", "TiB"];
  let value = bytes;
  let unit = "B";
  for (const nextUnit of units) {
    value /= 1024;
    unit = nextUnit;
    if (value < 1024) break;
  }
  return `${value.toFixed(2)} ${unit}`;
}

function printHuman(result, projectRows = null) {
  const capacity =
    projectRows && projectRows !== result.validRows
      ? estimateCapacity(projectRows, result.averageNameBytes)
      : result.capacityEstimate;
  const lines = [
    "BGG catalog dump inspection",
    `Source: ${result.source}`,
    `Content type: ${result.contentType ?? "unknown"}`,
    `Headers: ${result.headers.join(", ")}`,
    `Mapping: ${JSON.stringify(result.columnMapping)}`,
    `Rows: ${result.rows} total; ${result.validRows} valid; ${result.invalidRows} invalid`,
    `IDs: ${result.distinctIds} distinct; ${result.duplicateRows} duplicate rows; range ${result.idMin ?? "n/a"}-${result.idMax ?? "n/a"}`,
    `Rank coverage: ${result.rankedRows} ranked / ${result.unrankedRows} unranked`,
    `Rating coverage: ${result.ratedRows} with average rating`,
    `Source bytes: ${formatBytes(result.sourceBytes)}; CSV bytes: ${formatBytes(result.csvBytes)}`,
    `SHA-256: ${result.sourceSha256}`,
    `Duration: ${result.durationMs} ms`,
    `Capacity estimate for ${capacity.validRows} valid rows: ${formatBytes(capacity.estimatedLightCatalogBytes)}`,
    `Sample rows: ${JSON.stringify(result.sampleRows)}`,
  ];
  if (Object.keys(result.invalidReasons).length > 0) {
    lines.push(`Invalid reasons: ${JSON.stringify(result.invalidReasons)}`);
  }
  console.log(lines.join("\n"));
}

function printHelp() {
  console.log(`Usage:
  node scripts/inspect-bgg-catalog-dump.mjs --file PATH [options]
  node scripts/inspect-bgg-catalog-dump.mjs --url URL [options]

The URL mode uses BGG_APPLICATION_TOKEN from the environment and never prints
the token or writes the dump. It streams the response through validation.

Options:
  --id-column NAME       Explicit ID header after the first schema inspection
  --name-column NAME     Explicit primary-name header
  --rank-column NAME     Explicit rank header
  --rating-column NAME   Explicit average-rating header
  --max-bytes N          Safety limit for the downloaded/source bytes
  --project-rows N       Estimate lightweight storage for a projected row count
  --gzip                 Decompress gzip input
  --format text|json     Output format; default text
  --help                 Show this help

The tool is a feasibility inspector, not a production importer. It does not
write to Supabase, does not schedule jobs, and does not commit dump contents.
`);
}

export async function main(argv = process.argv.slice(2)) {
  const args = parseArgs(argv);
  if (args.help) {
    printHelp();
    return;
  }
  const result = args.file
    ? await inspectFile(args.file, {
        columns: args.columns,
        maxBytes: args.maxBytes,
        gzip: args.gzip,
      })
    : await inspectUrl(args.url ?? BGG_CATALOG_DUMP_URL, {
        columns: args.columns,
        maxBytes: args.maxBytes,
        gzip: args.gzip,
      });
  if (args.projectRows && args.projectRows !== result.validRows) {
    result.projectedCapacityEstimate = estimateCapacity(
      args.projectRows,
      result.averageNameBytes,
    );
  }
  if (args.format === "json") console.log(JSON.stringify(result, null, 2));
  else printHuman(result, args.projectRows);
}

const isMain =
  process.argv[1] &&
  resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  main().catch((error) => {
    const message = error instanceof Error ? error.message : "Unknown error";
    console.error(`Dump inspection failed: ${message}`);
    process.exitCode = 2;
  });
}
