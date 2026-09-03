import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { isSameOriginMutation } from "@/lib/request-security";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";
import {
  isPermanentConfirmation,
  permanentRetryId,
  purgeAccount,
} from "@/modules/account/purge";
import { accountAdminRequest } from "@/modules/account/purge.server";

export const runtime = "nodejs";

const noStoreHeaders = { "cache-control": "no-store" };

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED", message: "Sign in is required." } },
      { status: 401, headers: noStoreHeaders },
    );
  }
  const status = await auth.supabase.rpc("get_own_account_status");
  if (status.error || !status.data) {
    logger.error("account.status.read_failed", {
      userId: auth.user.id,
      code: status.error?.code ?? "EMPTY_RESULT",
    });
    return NextResponse.json(
      {
        error: {
          code: "ACCOUNT_STATUS_UNAVAILABLE",
          message: "Account status is unavailable.",
        },
      },
      { status: 503, headers: noStoreHeaders },
    );
  }
  return NextResponse.json(status.data, {
    status: 200,
    headers: noStoreHeaders,
  });
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      {
        error: {
          code: "ORIGIN_REJECTED",
          message: "Request origin was rejected.",
        },
      },
      { status: 403, headers: noStoreHeaders },
    );
  }
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED", message: "Sign in is required." } },
      { status: 401, headers: noStoreHeaders },
    );
  }
  const restored = await auth.supabase.rpc("cancel_account_deletion");
  if (restored.error || !restored.data) {
    logger.error("account.delete.cancel_failed", {
      userId: auth.user.id,
      code: restored.error?.code ?? "EMPTY_RESULT",
    });
    const noLongerCancelable = restored.error?.code === "55000";
    return NextResponse.json(
      {
        error: {
          code: noLongerCancelable
            ? "DELETE_CANCELLATION_CLOSED"
            : "DELETE_CANCELLATION_FAILED",
          message: noLongerCancelable
            ? "Account deletion can no longer be cancelled."
            : "The request could not be completed.",
        },
      },
      {
        status: noLongerCancelable ? 409 : 503,
        headers: noStoreHeaders,
      },
    );
  }
  return NextResponse.json(
    { ok: true, recovery: restored.data },
    { status: 200, headers: noStoreHeaders },
  );
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      {
        error: {
          code: "ORIGIN_REJECTED",
          message: "Request origin was rejected.",
        },
      },
      { status: 403, headers: noStoreHeaders },
    );
  }
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED", message: "Sign in is required." } },
      { status: 401, headers: noStoreHeaders },
    );
  }
  const body: unknown = await request.json().catch(() => null);
  const retryId = permanentRetryId(body);
  if (!retryId && !isPermanentConfirmation(body, auth.user.id)) {
    return NextResponse.json(
      { error: { code: "PERMANENT_CONFIRMATION_REQUIRED" } },
      { status: 400, headers: noStoreHeaders },
    );
  }
  const deletion = retryId
    ? await auth.supabase.rpc("retry_permanent_account_deletion", {
        p_request_id: retryId,
      })
    : await auth.supabase.rpc("request_permanent_account_deletion", {
        p_confirmation: "DELETE",
      });
  if (deletion.error || !deletion.data) {
    logger.error("account.delete.request_failed", {
      userId: auth.user.id,
      code: deletion.error?.code ?? "EMPTY_RESULT",
    });
    return NextResponse.json(
      {
        error: {
          code: "DELETE_FAILED",
          message: "The request could not be completed.",
        },
      },
      { status: 503, headers: noStoreHeaders },
    );
  }
  try {
    await purgeAccount(accountAdminRequest, auth.user.id);
  } catch {
    return NextResponse.json(
      { ok: false, status: "pending", deletion: deletion.data },
      { status: 202, headers: noStoreHeaders },
    );
  }
  const signOut = await auth.supabase.auth.signOut();
  if (signOut.error) {
    logger.warn("account.delete.sign_out_failed", {
      userId: auth.user.id,
      code: signOut.error.code,
    });
  }
  return NextResponse.json(
    { ok: true, status: "deleted" },
    { status: 200, headers: noStoreHeaders },
  );
}
