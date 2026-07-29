import { NextRequest, NextResponse } from "next/server";

import { isLocale } from "@/i18n";
import { createRouteClient } from "@/lib/supabase/server";

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  const safeLocale = isLocale(locale) ? locale : "en";
  const code = request.nextUrl.searchParams.get("code");
  const requestedNext = request.nextUrl.searchParams.get("next");
  const safeNext =
    requestedNext?.startsWith(`/${safeLocale}/`) &&
    !requestedNext.startsWith("//")
      ? requestedNext
      : undefined;
  const redirectUrl = new URL(`/${safeLocale}/home`, request.url);

  if (!code) {
    redirectUrl.pathname = `/${safeLocale}/auth/sign-in`;
    redirectUrl.searchParams.set("error", "missing_code");
    return NextResponse.redirect(redirectUrl);
  }

  const routeClient = createRouteClient(request);
  if (!routeClient) {
    return NextResponse.redirect(redirectUrl);
  }
  const { error } = await routeClient.client.auth.exchangeCodeForSession(code);
  if (error) {
    redirectUrl.pathname = `/${safeLocale}/auth/sign-in`;
    redirectUrl.searchParams.set("error", "expired_link");
  } else {
    const { data: profile } = await routeClient.client
      .from("profiles")
      .select("onboarding_completed_at")
      .maybeSingle();
    redirectUrl.pathname = profile?.onboarding_completed_at
      ? (safeNext ?? `/${safeLocale}/home`)
      : `/${safeLocale}/onboarding`;
  }
  return routeClient.applyTo(NextResponse.redirect(redirectUrl));
}
