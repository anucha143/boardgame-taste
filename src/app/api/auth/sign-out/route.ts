import { NextRequest, NextResponse } from "next/server";

import { isSameOriginMutation } from "@/lib/request-security";
import { createClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { error: { code: "ORIGIN_REJECTED" } },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const supabase = await createClient();
  if (supabase) await supabase.auth.signOut();
  return NextResponse.json(
    { ok: true },
    { headers: { "cache-control": "no-store" } },
  );
}
