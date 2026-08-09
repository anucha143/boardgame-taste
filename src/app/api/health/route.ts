import { timingSafeEqual } from "node:crypto";
import { NextRequest, NextResponse } from "next/server";

import { env } from "@/lib/env";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getCatalogRolloutMetrics } from "@/modules/catalog/rollout-observability.server";
import { getCatalogFeatureFlags } from "@/modules/catalog/rollout.server";

export const dynamic = "force-dynamic";

function secretsMatch(provided: string, expected: string) {
  const left = Buffer.from(provided);
  const right = Buffer.from(expected);
  return left.length === right.length && timingSafeEqual(left, right);
}

export async function GET(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  const deep = request.nextUrl.searchParams.get("deep") === "1";
  const base = {
    service: "boardgame-taste-web",
    timestamp: new Date().toISOString(),
    requestId,
  };

  if (deep) {
    const provided =
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "") ?? "";
    if (
      !env.HEALTHCHECK_SECRET ||
      !secretsMatch(provided, env.HEALTHCHECK_SECRET)
    ) {
      return NextResponse.json(
        { ...base, status: "unauthorized" },
        {
          status: 401,
          headers: {
            "cache-control": "no-store",
            "x-request-id": requestId,
          },
        },
      );
    }

    const admin = createAdminClient();
    const startedAt = performance.now();
    const database = admin
      ? await admin
          .from("account_state_versions")
          .select("user_id", { count: "exact", head: true })
      : { error: new Error("admin client unavailable") };
    const databaseLatencyMs = Math.round(performance.now() - startedAt);
    let catalogMetrics = null;
    let catalogMetricsAvailable = false;
    if (admin && !database.error) {
      try {
        catalogMetrics = await getCatalogRolloutMetrics(admin);
        catalogMetricsAvailable = true;
      } catch {
        catalogMetricsAvailable = false;
      }
    }
    const flags = getCatalogFeatureFlags();
    const catalogReady =
      catalogMetricsAvailable &&
      (!flags.catalog_v2_search ||
        catalogMetrics?.snapshot.status === "active");
    const healthy = !database.error && catalogReady;
    return NextResponse.json(
      {
        ...base,
        status: healthy ? "ok" : "degraded",
        dependencies: {
          database: {
            status: database.error ? "error" : "ok",
            latencyMs: databaseLatencyMs,
          },
          catalog: {
            status: catalogReady ? "ok" : "error",
            flags,
            metrics: catalogMetrics,
          },
        },
      },
      {
        status: healthy ? 200 : 503,
        headers: {
          "cache-control": "no-store",
          "x-request-id": requestId,
        },
      },
    );
  }

  return NextResponse.json(
    {
      ...base,
      status: "ok",
    },
    {
      headers: {
        "cache-control": "no-store",
        "x-request-id": requestId,
      },
    },
  );
}
