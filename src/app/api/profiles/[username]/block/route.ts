import { NextRequest, NextResponse } from "next/server";

import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

export const runtime = "nodejs";

async function context(username: string) {
  const auth = await getAuthenticatedUser();
  if (!auth) return { auth: null, target: null };
  const admin = createAdminClient();
  if (!admin) return { auth, target: null };
  const target = await admin
    .from("profiles")
    .select("user_id")
    .eq("username", username.toLowerCase())
    .eq("account_status", "active")
    .maybeSingle();
  return { auth, target: target.data };
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  const { auth, target } = await context(username);
  if (!auth) {
    return NextResponse.json(
      { authenticated: false, blocked: false },
      { headers: { "cache-control": "no-store" } },
    );
  }
  if (!target) {
    return NextResponse.json(
      { error: { code: "PROFILE_NOT_FOUND" } },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  const result = await auth.supabase
    .from("profile_blocks")
    .select("blocked_user_id")
    .eq("blocker_user_id", auth.user.id)
    .eq("blocked_user_id", target.user_id)
    .maybeSingle();
  return NextResponse.json(
    { authenticated: true, blocked: Boolean(result.data) },
    { headers: { "cache-control": "no-store" } },
  );
}

async function mutate(
  request: NextRequest,
  username: string,
  method: "POST" | "DELETE",
) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { error: { code: "ORIGIN_REJECTED" } },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const { auth, target } = await context(username);
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED" } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }
  if (!target || target.user_id === auth.user.id) {
    return NextResponse.json(
      { error: { code: "PROFILE_NOT_FOUND" } },
      { status: 404, headers: { "cache-control": "no-store" } },
    );
  }
  const result =
    method === "POST"
      ? await auth.supabase.from("profile_blocks").upsert({
          blocker_user_id: auth.user.id,
          blocked_user_id: target.user_id,
        })
      : await auth.supabase
          .from("profile_blocks")
          .delete()
          .eq("blocker_user_id", auth.user.id)
          .eq("blocked_user_id", target.user_id);
  if (result.error) {
    return NextResponse.json(
      { error: { code: "BLOCK_UPDATE_FAILED" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json(
    { blocked: method === "POST" },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  return mutate(request, (await params).username, "POST");
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  return mutate(request, (await params).username, "DELETE");
}
