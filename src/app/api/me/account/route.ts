import { NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { isSameOriginMutation } from "@/lib/request-security";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

export const runtime = "nodejs";

export async function DELETE(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { error: { code: "ORIGIN_REJECTED", message: "Request origin was rejected." } },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED", message: "Sign in is required." } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }
  const deletion = await auth.supabase.rpc("request_account_deletion");
  if (deletion.error || !deletion.data) {
    logger.error("account.delete.request_failed", {
      userId: auth.user.id,
      code: deletion.error?.code ?? "EMPTY_RESULT",
    });
    return NextResponse.json(
      { error: { code: "DELETE_FAILED", message: "The request could not be completed." } },
      { status: 503, headers: { "cache-control": "no-store" } },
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
    { ok: true, deletion: deletion.data },
    { status: 202, headers: { "cache-control": "no-store" } },
  );
}
