import { NextRequest, NextResponse } from "next/server";

import { createRouteClient } from "@/lib/supabase/server";

export async function GET(request: NextRequest) {
  const routeClient = createRouteClient(request);
  if (!routeClient) {
    return NextResponse.json(
      { confirmed: false },
      { headers: { "cache-control": "no-store" } },
    );
  }

  const result = await routeClient.client.auth.getUser();
  const response = NextResponse.json(
    { confirmed: Boolean(result.data.user) },
    { headers: { "cache-control": "no-store" } },
  );
  return routeClient.applyTo(response);
}
