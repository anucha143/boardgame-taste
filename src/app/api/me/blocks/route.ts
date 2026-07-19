import { NextResponse } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthenticatedUser();
  const admin = createAdminClient();
  if (!auth || !admin) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED" } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }
  const blocks = await admin
    .from("profile_blocks")
    .select("blocked_user_id")
    .eq("blocker_user_id", auth.user.id);
  if (blocks.error) {
    return NextResponse.json(
      { error: { code: "BLOCKS_UNAVAILABLE" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  const ids = (blocks.data ?? []).map((item) => item.blocked_user_id as string);
  if (ids.length === 0) {
    return NextResponse.json(
      { data: [] },
      { headers: { "cache-control": "no-store" } },
    );
  }
  const profiles = await admin
    .from("profiles")
    .select("username,display_name")
    .in("user_id", ids);
  if (profiles.error) {
    return NextResponse.json(
      { error: { code: "BLOCKS_UNAVAILABLE" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json(
    {
      data: (profiles.data ?? []).map((profile) => ({
        username: String(profile.username),
        displayName: profile.display_name,
      })),
    },
    { headers: { "cache-control": "no-store" } },
  );
}
