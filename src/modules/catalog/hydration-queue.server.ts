import type { SupabaseClient } from "@supabase/supabase-js";

import { logger } from "@/lib/logger";
import type { Database } from "@/types/database.generated";

import { BggGameNotFoundError, getCatalogErrorTelemetry } from "./errors";
import type { CatalogService } from "./service";
import { assertServerOnly } from "./server-only-guard";

assertServerOnly("catalog/hydration-queue.server");

export const CATALOG_HYDRATION_BATCH_SIZE = 12;

export const CATALOG_HYDRATION_PRIORITY = {
  detail_open: 100,
  library: 90,
  hot: 60,
  discover_first_page: 40,
  maintenance: 10,
} as const;

export type CatalogHydrationSource = keyof typeof CATALOG_HYDRATION_PRIORITY;
type AdminClient = SupabaseClient<Database>;
type SyncJob =
  Database["public"]["Functions"]["claim_bgg_sync_jobs"]["Returns"][number];

export interface CatalogHydrationWorkerResult {
  claimed: number;
  succeeded: number;
  retryable: number;
  failed: number;
  statusUpdateFailures: number;
}

export interface CatalogHydrationDemandResult {
  queued: number;
  worker: CatalogHydrationWorkerResult | null;
}

export async function enqueueCatalogDetailHydration(
  admin: AdminClient,
  bggIds: number[],
  source: CatalogHydrationSource,
) {
  const uniqueIds = [
    ...new Set(
      bggIds.filter((bggId) => Number.isSafeInteger(bggId) && bggId > 0),
    ),
  ].slice(0, CATALOG_HYDRATION_BATCH_SIZE);
  if (uniqueIds.length === 0) return 0;

  const result = await admin.rpc("enqueue_bgg_detail_hydration", {
    p_bgg_ids: uniqueIds,
    p_priority: CATALOG_HYDRATION_PRIORITY[source],
    p_source: source,
  });
  if (result.error) {
    throw new Error(`Catalog hydration enqueue failed: ${result.error.code}`);
  }
  return Number(result.data ?? 0);
}

export async function fulfillCatalogHydrationDemand({
  admin,
  service,
  bggIds,
  source,
}: {
  admin: AdminClient;
  service: CatalogService;
  bggIds: number[];
  source: CatalogHydrationSource;
}): Promise<CatalogHydrationDemandResult> {
  const queued = await enqueueCatalogDetailHydration(admin, bggIds, source);
  if (queued === 0) return { queued, worker: null };

  return {
    queued,
    worker: await processCatalogHydrationQueue({
      admin,
      service,
      workerId: `demand-${crypto.randomUUID()}`,
      detailOnly: true,
    }),
  };
}

export async function processCatalogHydrationQueue({
  admin,
  service,
  workerId,
  now = () => new Date(),
  random = Math.random,
  detailOnly = false,
}: {
  admin: AdminClient;
  service: CatalogService;
  workerId: string;
  now?: () => Date;
  random?: () => number;
  detailOnly?: boolean;
}): Promise<CatalogHydrationWorkerResult> {
  const claim = detailOnly
    ? await admin.rpc("claim_bgg_detail_hydration_jobs", {
        p_worker_id: workerId,
        p_limit: CATALOG_HYDRATION_BATCH_SIZE,
      })
    : await admin.rpc("claim_bgg_sync_jobs", {
        p_worker_id: workerId,
        p_limit: CATALOG_HYDRATION_BATCH_SIZE,
      });
  if (claim.error) {
    throw new Error(`Catalog hydration claim failed: ${claim.error.code}`);
  }

  const jobs = claim.data ?? [];
  const result: CatalogHydrationWorkerResult = {
    claimed: jobs.length,
    succeeded: 0,
    retryable: 0,
    failed: 0,
    statusUpdateFailures: 0,
  };
  const gameJobs = jobs.filter((job) => job.job_type === "game_detail");
  if (gameJobs.length > 0) {
    await processGameDetailBatch({
      admin,
      service,
      workerId,
      jobs: gameJobs,
      result,
      now,
      random,
    });
  }

  for (const job of jobs.filter((item) => item.job_type !== "game_detail")) {
    try {
      if (job.job_type === "hot") {
        await service.hot({
          type:
            job.external_key === "boardgameexpansion"
              ? "boardgameexpansion"
              : "boardgame",
        });
      } else {
        const [query, exactValue] = String(job.external_key).split("|exact=");
        if (!query) throw new Error("Invalid catalog search refresh job.");
        await service.search({ query, exact: exactValue === "1" });
      }
      await settleJob(admin, workerId, job, null, result, now, random);
    } catch (error) {
      await settleJob(admin, workerId, job, error, result, now, random);
    }
  }

  return result;
}

async function processGameDetailBatch({
  admin,
  service,
  workerId,
  jobs,
  result,
  now,
  random,
}: {
  admin: AdminClient;
  service: CatalogService;
  workerId: string;
  jobs: SyncJob[];
  result: CatalogHydrationWorkerResult;
  now: () => Date;
  random: () => number;
}) {
  const validJobs = jobs.filter((job) => isValidBggId(job.external_key));
  const invalidJobs = jobs.filter((job) => !isValidBggId(job.external_key));
  for (const job of invalidJobs) {
    await settleJob(
      admin,
      workerId,
      job,
      new BggGameNotFoundError(),
      result,
      now,
      random,
    );
  }
  if (validJobs.length === 0) return;

  await hydrateJobSubset(validJobs);

  async function hydrateJobSubset(subset: SyncJob[]): Promise<void> {
    try {
      const hydration = await service.hydrateGames(
        subset.map((job) => ({ bggId: Number(job.external_key) })),
      );
      const completed = subset.filter((job) => {
        const bggId = Number(job.external_key);
        return (
          hydration.freshIds.has(bggId) || hydration.refreshedIds.has(bggId)
        );
      });
      const incomplete = subset.filter((job) => !completed.includes(job));
      for (const job of completed) {
        await settleJob(admin, workerId, job, null, result, now, random);
      }
      const loadCode = getCatalogErrorTelemetry(hydration.loadError).code;
      if (
        incomplete.length > 1 &&
        (loadCode === "BGG_RESPONSE_INVALID" ||
          loadCode === "BGG_RESPONSE_TOO_LARGE")
      ) {
        const middle = Math.ceil(incomplete.length / 2);
        await hydrateJobSubset(incomplete.slice(0, middle));
        await hydrateJobSubset(incomplete.slice(middle));
        return;
      }
      for (const job of incomplete) {
        await settleJob(
          admin,
          workerId,
          job,
          hydration.loadError ?? new BggGameNotFoundError(),
          result,
          now,
          random,
        );
      }
    } catch (error) {
      for (const job of subset) {
        await settleJob(admin, workerId, job, error, result, now, random);
      }
    }
  }
}

async function settleJob(
  admin: AdminClient,
  workerId: string,
  job: SyncJob,
  error: unknown | null,
  result: CatalogHydrationWorkerResult,
  now: () => Date,
  random: () => number,
) {
  if (!error) {
    const completion = await admin
      .from("bgg_sync_jobs")
      .update({
        status: "succeeded",
        locked_at: null,
        locked_by: null,
        last_error_code: null,
      })
      .eq("id", job.id)
      .eq("locked_by", workerId);
    if (completion.error) {
      result.statusUpdateFailures += 1;
      logger.error("catalog.hydration.status_update_failed", {
        jobId: job.id,
        code: completion.error.code,
      });
      return;
    }
    result.succeeded += 1;
    return;
  }

  const telemetry = getCatalogErrorTelemetry(error);
  const retryable =
    (telemetry.retryable || telemetry.code === "CATALOG_UNAVAILABLE") &&
    job.attempts < job.max_attempts;
  const update = await admin
    .from("bgg_sync_jobs")
    .update({
      status: retryable ? "retryable" : "failed",
      locked_at: null,
      locked_by: null,
      last_error_code: telemetry.code,
      ...(retryable
        ? {
            next_run_at: calculateHydrationRetryAt(
              now(),
              job.attempts,
              random(),
            ).toISOString(),
          }
        : {}),
    })
    .eq("id", job.id)
    .eq("locked_by", workerId);
  if (update.error) {
    result.statusUpdateFailures += 1;
    logger.error("catalog.hydration.status_update_failed", {
      jobId: job.id,
      code: update.error.code,
    });
    return;
  }

  result[retryable ? "retryable" : "failed"] += 1;
  logger[retryable ? "warn" : "error"](
    retryable
      ? "catalog.hydration.retry_scheduled"
      : "catalog.hydration.dead_lettered",
    {
      jobId: job.id,
      source: job.request_source ?? "maintenance",
      attempt: job.attempts,
      code: telemetry.code,
      upstreamStatus: telemetry.upstreamStatus,
    },
  );
}

export function calculateHydrationRetryAt(
  now: Date,
  attempt: number,
  random: number,
) {
  const baseDelayMs = Math.min(60, 2 ** Math.max(0, attempt - 1)) * 60_000;
  const boundedRandom = Math.max(0, Math.min(1, random));
  const jitterFactor = 0.75 + boundedRandom * 0.5;
  const delayMs = Math.min(60 * 60_000, Math.round(baseDelayMs * jitterFactor));
  return new Date(now.getTime() + delayMs);
}

function isValidBggId(value: string) {
  return (
    /^\d+$/.test(value) &&
    Number.isSafeInteger(Number(value)) &&
    Number(value) > 0
  );
}
