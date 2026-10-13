import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";
import {
  CreateReportSchema,
  createReportReference,
} from "@/modules/moderation/report";

export const runtime = "nodejs";

export async function POST(request: NextRequest) {
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      {
        error: {
          code: "REPORT_ORIGIN_REJECTED",
          message: "Request origin was rejected.",
        },
        requestId,
      },
      {
        status: 403,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
  let allowed = false;
  try {
    allowed = await consumeRateLimit(
      request,
      "profile-report",
      5,
      60 * 60 * 1_000,
    );
  } catch (error) {
    logger.error("moderation.report.rate_limit_failed", {
      requestId,
      error: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json(
      {
        error: {
          code: "REPORT_UNAVAILABLE",
          message: "Reporting is temporarily unavailable.",
        },
        requestId,
      },
      {
        status: 503,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
  if (!allowed) {
    return NextResponse.json(
      {
        error: { code: "REPORT_RATE_LIMITED", message: "Too many reports." },
        requestId,
      },
      {
        status: 429,
        headers: {
          "cache-control": "no-store",
          "retry-after": "3600",
          "x-request-id": requestId,
        },
      },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: { code: "REPORT_INVALID_JSON", message: "Invalid JSON body." },
        requestId,
      },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }

  const parsed = CreateReportSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "REPORT_INPUT_INVALID",
          message: "Check the report fields.",
        },
        requestId,
      },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }

  let reference = createReportReference();
  const admin = createAdminClient();
  if (admin) {
    const target = await admin
      .from("profiles")
      .select(
        "user_id,username,display_name,bio,profile_visibility,account_status",
      )
      .eq("username", parsed.data.username)
      .eq("account_status", "active")
      .in("profile_visibility", ["public", "unlisted"])
      .maybeSingle();
    if (target.error) {
      logger.error("moderation.report.target_lookup_failed", {
        requestId,
        error: target.error.message,
      });
      return NextResponse.json(
        {
          error: {
            code: "REPORT_UNAVAILABLE",
            message: "Reporting is temporarily unavailable.",
          },
          requestId,
        },
        {
          status: 503,
          headers: { "cache-control": "no-store", "x-request-id": requestId },
        },
      );
    }
    if (!target.data) {
      return NextResponse.json(
        {
          error: {
            code: "PROFILE_NOT_FOUND",
            message: "The profile was not found.",
          },
          requestId,
        },
        {
          status: 404,
          headers: { "cache-control": "no-store", "x-request-id": requestId },
        },
      );
    }

    const auth = await getAuthenticatedUser();
    if (auth?.user.id === target.data.user_id) {
      return NextResponse.json(
        {
          error: {
            code: "REPORT_SELF_NOT_ALLOWED",
            message: "You cannot report your own profile.",
          },
          requestId,
        },
        {
          status: 400,
          headers: { "cache-control": "no-store", "x-request-id": requestId },
        },
      );
    }
    let persisted = false;
    for (let attempt = 0; attempt < 3 && !persisted; attempt += 1) {
      if (attempt > 0) reference = createReportReference();
      const insert = await admin.from("profile_reports").insert({
        public_reference: reference,
        reporter_user_id: auth?.user.id ?? null,
        reported_user_id: target.data.user_id,
        reason: parsed.data.reason,
        details: parsed.data.details || null,
        content_snapshot: {
          username: String(target.data.username),
          displayName: target.data.display_name,
          bio: target.data.bio,
          visibility: target.data.profile_visibility,
        },
      });
      if (!insert.error) {
        persisted = true;
      } else if (insert.error.code !== "23505") {
        logger.error("moderation.report.persist_failed", {
          requestId,
          error: insert.error.message,
        });
        break;
      }
    }
    if (!persisted) {
      return NextResponse.json(
        {
          error: {
            code: "REPORT_UNAVAILABLE",
            message: "Reporting is temporarily unavailable.",
          },
          requestId,
        },
        {
          status: 503,
          headers: { "cache-control": "no-store", "x-request-id": requestId },
        },
      );
    }
  }
  logger.info("moderation.report.received", {
    requestId,
    route: "/api/reports",
    code: parsed.data.reason,
  });

  return NextResponse.json(
    { reference, requestId },
    {
      status: 201,
      headers: { "cache-control": "no-store", "x-request-id": requestId },
    },
  );
}
