import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { purgeAccount, sweepAccountStorage } from "@/modules/account/purge";
import { accountAdminRequest } from "@/modules/account/purge.server";
import { listIndexedGames } from "@/modules/catalog/browse.server";
import { hydrateDiscoveryCatalog } from "@/modules/catalog/discovery-index.server";
import { processCatalogHydrationQueue } from "@/modules/catalog/hydration-queue.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";
import { processProfileSocialArtifactQueue } from "@/modules/profiles/social-artifact.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string) {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function GET(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  const provided =
    request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
  if (!secret || !secretsMatch(provided, secret)) {
    return NextResponse.json(
      { error: { code: "CRON_UNAUTHORIZED" } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }

  const service = getCatalogService();
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      { error: { code: "CRON_STORAGE_UNAVAILABLE" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  const workerId = `cron-${crypto.randomUUID()}`;
  let accountsPurged = 0;
  let accountPurgeFailures = 0;
  const deletionClaim = await admin.rpc("claim_due_account_deletions", {
    p_worker_id: workerId,
    p_limit: 20,
  });
  if (deletionClaim.error) {
    logger.error("cron.account_deletion_claim_failed", {
      code: deletionClaim.error.code,
    });
    return NextResponse.json(
      { error: { code: "CRON_ACCOUNT_DELETION_CLAIM_FAILED" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  for (const deletion of deletionClaim.data ?? []) {
    let failureCode: string | undefined;
    try {
      await purgeAccount(accountAdminRequest, deletion.user_id);
    } catch (error) {
      failureCode =
        error instanceof Error ? error.message : "ACCOUNT_PURGE_FAILED";
    }
    if (!failureCode) {
      accountsPurged += 1;
      continue;
    }

    const release = await admin
      .from("account_deletion_requests")
      .update({ status: "requested", locked_at: null, locked_by: null })
      .eq("id", deletion.id)
      .eq("status", "processing")
      .eq("locked_by", workerId);
    logger.error("cron.account_deletion_failed", {
      requestId: deletion.id,
      code: failureCode,
      releaseCode: release.error?.code,
    });
    accountPurgeFailures += 1;
  }

  const cleanups = await admin
    .from("account_storage_cleanup_jobs")
    .select("user_id,auth_deleted_at,cleanup_after")
    .lte("cleanup_after", new Date().toISOString())
    .order("cleanup_after")
    .limit(20);
  if (cleanups.error) {
    return NextResponse.json(
      { error: { code: "ACCOUNT_CLEANUP_UNAVAILABLE" } },
      { status: 503 },
    );
  }
  for (const cleanup of cleanups.data ?? []) {
    try {
      if (!cleanup.auth_deleted_at) {
        await purgeAccount(accountAdminRequest, cleanup.user_id);
      } else {
        await sweepAccountStorage(accountAdminRequest, cleanup.user_id);
        const settled = await admin
          .from("account_storage_cleanup_jobs")
          .delete()
          .eq("user_id", cleanup.user_id)
          .eq("cleanup_after", cleanup.cleanup_after);
        if (settled.error) throw settled.error;
      }
    } catch {
      accountPurgeFailures += 1;
      logger.error("cron.account_storage_cleanup_failed", {
        userId: cleanup.user_id,
      });
    }
  }

  let jobs;
  try {
    jobs = await processCatalogHydrationQueue({
      admin,
      service,
      workerId,
    });
  } catch (error) {
    logger.error("cron.bgg_job_claim_failed", {
      code: error instanceof Error ? error.message.slice(0, 100) : "unknown",
    });
    return NextResponse.json(
      { error: { code: "CRON_JOB_CLAIM_FAILED" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }

  let socialArtifacts;
  try {
    socialArtifacts = await processProfileSocialArtifactQueue({
      admin,
      workerId: `${workerId}-social`,
    });
  } catch (error) {
    logger.error("cron.profile_social_artifact_claim_failed", {
      code: error instanceof Error ? error.message.slice(0, 100) : "unknown",
    });
    return NextResponse.json(
      { error: { code: "CRON_SOCIAL_ARTIFACT_FAILED" }, jobs },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }

  const now = new Date();
  const [rateLimitCleanup, recommendationCleanup, jobCleanup] =
    await Promise.all([
      admin
        .from("api_rate_limits")
        .delete()
        .lt("expires_at", now.toISOString()),
      admin
        .from("recommendation_runs")
        .delete()
        .lt(
          "created_at",
          new Date(now.getTime() - 90 * 86_400_000).toISOString(),
        ),
      admin
        .from("bgg_sync_jobs")
        .delete()
        .in("status", ["succeeded", "failed"])
        .lt(
          "updated_at",
          new Date(now.getTime() - 30 * 86_400_000).toISOString(),
        ),
    ]);
  const cleanupError =
    rateLimitCleanup.error ?? recommendationCleanup.error ?? jobCleanup.error;
  if (cleanupError) {
    logger.error("cron.maintenance_cleanup_failed", {
      code: cleanupError.code,
    });
    return NextResponse.json(
      {
        error: { code: "CRON_MAINTENANCE_FAILED" },
        jobs,
      },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }

  const result = await service.hot({ type: "boardgame" });
  const indexed = await listIndexedGames(admin);
  const discovery = await hydrateDiscoveryCatalog(
    service,
    new Set(indexed.games.map((game) => game.bggId)),
    3,
  );
  return NextResponse.json(
    {
      ok: true,
      refreshed: result.data.games.length,
      cache: result.cache,
      discovery,
      jobs,
      socialArtifacts,
      accountDeletions: {
        purged: accountsPurged,
        failed: accountPurgeFailures,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
