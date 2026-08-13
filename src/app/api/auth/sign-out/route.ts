import { NextRequest, NextResponse } from "next/server";

import { isSameOriginMutation } from "@/lib/request-security";
import { createRouteClient } from "@/lib/supabase/server";

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { error: { code: "ORIGIN_REJECTED" } },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const routeClient = createRouteClient(request);
  const result = routeClient
    ? await routeClient.client.auth.signOut()
    : { error: null };
  const response = NextResponse.json(
    { ok: !result.error },
    {
      status: result.error ? 503 : 200,
      headers: { "cache-control": "no-store" },
    },
  );
  return routeClient?.applyTo(response) ?? response;
}
