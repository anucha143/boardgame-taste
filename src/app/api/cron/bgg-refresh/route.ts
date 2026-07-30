import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { listIndexedGames } from "@/modules/catalog/browse.server";
import { hydrateDiscoveryCatalog } from "@/modules/catalog/discovery-index.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";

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
  let succeeded = 0;
  let failed = 0;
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
    const profile = await admin
      .from("profiles")
      .select("avatar_path")
      .eq("user_id", deletion.user_id)
      .maybeSingle();
    let failureCode = profile.error?.code;
    if (!failureCode && profile.data?.avatar_path) {
      const avatar = await admin.storage
        .from("avatars")
        .remove([profile.data.avatar_path]);
      failureCode = avatar.error
        ? String(avatar.error.statusCode ?? "AVATAR_DELETE_FAILED")
        : undefined;
    }
    const purge = failureCode
      ? null
      : await admin.auth.admin.deleteUser(deletion.user_id);
    failureCode = failureCode ?? purge?.error?.code;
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

  const claim = await admin.rpc("claim_bgg_sync_jobs", {
    p_worker_id: workerId,
    p_limit: 20,
  });
  if (claim.error) {
    return NextResponse.json(
      { error: { code: "CRON_JOB_CLAIM_FAILED" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  for (const job of claim.data ?? []) {
    try {
      if (job.job_type === "game_detail") {
        const bggId = Number(job.external_key);
        if (!Number.isInteger(bggId) || bggId < 1)
          throw new Error("invalid game job");
        await service.getGame({ bggId });
      } else if (job.job_type === "hot") {
        await service.hot({
          type:
            job.external_key === "boardgameexpansion"
              ? "boardgameexpansion"
              : "boardgame",
        });
      } else {
        const [query, exactValue] = String(job.external_key).split("|exact=");
        if (!query) throw new Error("invalid search job");
        await service.search({ query, exact: exactValue === "1" });
      }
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
      if (completion.error) throw new Error("job completion update failed");
      succeeded += 1;
    } catch (error) {
      const exhausted = Number(job.attempts) >= Number(job.max_attempts);
      const retry = await admin
        .from("bgg_sync_jobs")
        .update({
          status: exhausted ? "failed" : "retryable",
          locked_at: null,
          locked_by: null,
          last_error_code:
            error instanceof Error ? error.name.slice(0, 100) : "unknown",
          next_run_at: new Date(
            Date.now() + Math.min(60, 2 ** Number(job.attempts)) * 60_000,
          ).toISOString(),
        })
        .eq("id", job.id)
        .eq("locked_by", workerId);
      if (retry.error) {
        logger.error("cron.bgg_job_status_failed", {
          jobId: job.id,
          code: retry.error.code,
        });
      }
      failed += 1;
    }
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
        jobs: { succeeded, failed },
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
      jobs: { succeeded, failed },
      accountDeletions: {
        purged: accountsPurged,
        failed: accountPurgeFailures,
      },
    },
    { headers: { "cache-control": "no-store" } },
  );
}
