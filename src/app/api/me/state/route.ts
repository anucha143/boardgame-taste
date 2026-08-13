import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";
import { AccountStateSchema, type AccountState } from "@/modules/account/state";
import {
  loadAccountState,
  prepareAccountStateCatalog,
} from "@/modules/account/repository.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const responseHeaders = {
  "cache-control": "no-store, max-age=0",
  vary: "cookie",
};

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED", message: "Sign in is required." } },
      { status: 401, headers: responseHeaders },
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Account storage is not configured.",
        },
      },
      { status: 503, headers: responseHeaders },
    );
  }

  const profile = await admin
    .from("profiles")
    .select("account_status")
    .eq("user_id", auth.user.id)
    .maybeSingle();
  if (profile.error) {
    logger.error("account.state.lifecycle_load_failed", {
      userId: auth.user.id,
      code: profile.error.code,
    });
    return NextResponse.json(
      {
        error: {
          code: "ACCOUNT_LOAD_FAILED",
          message: "Account data is unavailable.",
        },
      },
      { status: 503, headers: responseHeaders },
    );
  }
  if (!profile.data || profile.data.account_status !== "active") {
    const pendingDeletion = profile.data?.account_status === "deleting";
    return NextResponse.json(
      {
        userId: auth.user.id,
        error: {
          code: pendingDeletion
            ? "ACCOUNT_DELETION_PENDING"
            : profile.data
              ? "ACCOUNT_UNAVAILABLE"
              : "ACCOUNT_NOT_READY",
          message: pendingDeletion
            ? "Finish deleting this account before creating it again."
            : profile.data
              ? "This account is unavailable."
              : "Your account is still being prepared.",
        },
      },
      { status: 409, headers: responseHeaders },
    );
  }

  try {
    const [state, version] = await Promise.all([
      loadAccountState(admin, auth.user.id),
      admin
        .from("account_state_versions")
        .select("revision")
        .eq("user_id", auth.user.id)
        .single(),
    ]);
    if (version.error) throw new Error(version.error.message);
    return NextResponse.json(
      {
        data: state,
        revision: Number(version.data.revision),
        userId: auth.user.id,
      },
      { headers: { ...responseHeaders, etag: `"${version.data.revision}"` } },
    );
  } catch (error) {
    logger.error("account.state.load_failed", {
      userId: auth.user.id,
      error: error instanceof Error ? error.message : "unknown",
    });
    return NextResponse.json(
      {
        error: {
          code: "ACCOUNT_LOAD_FAILED",
          message: "Account data is unavailable.",
        },
      },
      { status: 503, headers: responseHeaders },
    );
  }
}

export async function PUT(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      {
        error: {
          code: "ORIGIN_REJECTED",
          message: "Request origin was rejected.",
        },
      },
      { status: 403, headers: responseHeaders },
    );
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > 2_000_000) {
    return NextResponse.json(
      {
        error: {
          code: "PAYLOAD_TOO_LARGE",
          message: "Account payload is too large.",
        },
      },
      { status: 413, headers: responseHeaders },
    );
  }

  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED", message: "Sign in is required." } },
      { status: 401, headers: responseHeaders },
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error: {
          code: "SERVICE_UNAVAILABLE",
          message: "Account storage is not configured.",
        },
      },
      { status: 503, headers: responseHeaders },
    );
  }
  const expectedRevision = Number(
    request.headers.get("if-match")?.replaceAll('"', "") ?? Number.NaN,
  );
  if (!Number.isSafeInteger(expectedRevision) || expectedRevision < 0) {
    return NextResponse.json(
      {
        error: {
          code: "REVISION_REQUIRED",
          message: "Reload account data before saving.",
        },
      },
      { status: 428, headers: responseHeaders },
    );
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "INVALID_JSON",
          message: "The request body is invalid.",
        },
      },
      { status: 400, headers: responseHeaders },
    );
  }
  const parsed = AccountStateSchema.safeParse(body);
  if (!parsed.success) {
    return NextResponse.json(
      {
        error: {
          code: "ACCOUNT_INPUT_INVALID",
          message: "Check the account fields.",
        },
      },
      { status: 400, headers: responseHeaders },
    );
  }

  const locale =
    request.headers.get("x-meeplemate-locale") === "en" ? "en" : undefined;
  const completeOnboarding =
    request.headers.get("x-meeplemate-onboarding-complete") === "true";
  try {
    await prepareAccountStateCatalog(admin, parsed.data as AccountState);
    const saved = await auth.supabase.rpc("save_account_state_v6", {
      p_expected_revision: expectedRevision,
      p_state: parsed.data,
      p_complete_onboarding: completeOnboarding,
      ...(locale ? { p_locale: locale } : {}),
    });
    if (saved.error) {
      const conflict =
        saved.error.code === "23505" || saved.error.code === "23514";
      logger.error("account.state.save_failed", {
        userId: auth.user.id,
        code: saved.error.code,
      });
      return NextResponse.json(
        {
          error: {
            code: conflict ? "PROFILE_CONFLICT" : "ACCOUNT_SAVE_FAILED",
            message: conflict
              ? "That username is unavailable."
              : "Account data could not be saved.",
          },
        },
        { status: conflict ? 409 : 503, headers: responseHeaders },
      );
    }
    if (saved.data === null) {
      return NextResponse.json(
        {
          error: {
            code: "ACCOUNT_CONFLICT",
            message: "Account data changed on another device.",
          },
        },
        { status: 409, headers: responseHeaders },
      );
    }
    const nextRevision = Number(saved.data);
    return NextResponse.json(
      { ok: true, revision: nextRevision },
      { headers: { ...responseHeaders, etag: `"${nextRevision}"` } },
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "unknown";
    logger.error("account.state.save_failed", {
      userId: auth.user.id,
      error: message,
    });
    return NextResponse.json(
      {
        error: {
          code: "ACCOUNT_SAVE_FAILED",
          message: "Account data could not be saved.",
        },
      },
      { status: 503, headers: responseHeaders },
    );
  }
}
