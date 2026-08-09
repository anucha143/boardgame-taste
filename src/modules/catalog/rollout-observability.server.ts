import type { SupabaseClient } from "@supabase/supabase-js";

import type { Database } from "@/types/database.generated";

import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/rollout-observability.server");

type AdminClient = SupabaseClient<Database>;
type RolloutMetricsRow =
  Database["public"]["Functions"]["get_bgg_catalog_rollout_metrics"]["Returns"][number];

export interface CatalogRolloutMetrics {
  snapshot: {
    status: "active" | "missing";
    id: string | null;
    sourceFetchedAt: string | null;
    ageSeconds: number | null;
    rows: number | null;
  };
  queue: {
    depth: number;
    oldestAgeSeconds: number | null;
    pending: number;
    running: number;
    retryable: number;
    failed: number;
    maxAttempts: number;
  };
}

export async function getCatalogRolloutMetrics(
  admin: AdminClient,
): Promise<CatalogRolloutMetrics> {
  const result = await admin.rpc("get_bgg_catalog_rollout_metrics");
  if (result.error) {
    throw new Error(
      `Catalog rollout metrics unavailable: ${result.error.code}`,
    );
  }
  const row = result.data?.[0] as RolloutMetricsRow | undefined;
  if (!row)
    throw new Error("Catalog rollout metrics returned no aggregate row.");

  return {
    snapshot: {
      status: row.snapshot_status === "active" ? "active" : "missing",
      id: row.active_snapshot_id ?? null,
      sourceFetchedAt: row.snapshot_source_fetched_at ?? null,
      ageSeconds: nullableNumber(row.snapshot_age_seconds),
      rows: nullableNumber(row.snapshot_rows),
    },
    queue: {
      depth: numberOrZero(row.queue_depth),
      oldestAgeSeconds: nullableNumber(row.queue_oldest_age_seconds),
      pending: numberOrZero(row.queue_pending),
      running: numberOrZero(row.queue_running),
      retryable: numberOrZero(row.queue_retryable),
      failed: numberOrZero(row.queue_failed),
      maxAttempts: numberOrZero(row.queue_max_attempts),
    },
  };
}

function nullableNumber(value: number | null | undefined) {
  return value == null ? null : Number(value);
}

function numberOrZero(value: number | null | undefined) {
  return value == null ? 0 : Number(value);
}
