import { NextRequest, NextResponse } from "next/server";

import { isLocale } from "@/i18n";
import { createRouteClient } from "@/lib/supabase/server";
import { requiresMfa } from "@/modules/auth/mfa";

function safeDestination(
  locale: string,
  value: string | null,
): string | undefined {
  return value?.startsWith(`/${locale}/`) && !value.startsWith("//")
    ? value
    : undefined;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  const safeLocale = isLocale(locale) ? locale : "en";
  const query = request.nextUrl.searchParams;
  const intent = query.get("intent") === "sign-up" ? "sign-up" : "sign-in";
  const code = query.get("code");
  const tokenHash = query.get("token_hash");
  const safeNext = safeDestination(safeLocale, query.get("next"));
  const errorPage = new URL(
    `/${safeLocale}/auth/${intent}`,
    request.nextUrl.origin,
  );
  const routeClient = createRouteClient(request);

  if (!routeClient || query.has("error")) {
    errorPage.searchParams.set("error", "invalid_or_expired");
    if (safeNext) errorPage.searchParams.set("next", safeNext);
    return NextResponse.redirect(errorPage);
  }

  const verification = code
    ? await routeClient.client.auth.exchangeCodeForSession(code)
    : tokenHash && query.get("type") === "email"
      ? await routeClient.client.auth.verifyOtp({
          token_hash: tokenHash,
          type: "email",
        })
      : { error: new Error("Missing auth verifier.") };

  if (verification.error) {
    errorPage.searchParams.set("error", "invalid_or_expired");
    if (safeNext) errorPage.searchParams.set("next", safeNext);
    return routeClient.applyTo(NextResponse.redirect(errorPage));
  }

  const { data: profile } = await routeClient.client
    .from("profiles")
    .select("onboarding_completed_at")
    .maybeSingle();
  const destination = profile?.onboarding_completed_at
    ? (safeNext ?? `/${safeLocale}/home`)
    : `/${safeLocale}/onboarding`;
  const assurance =
    await routeClient.client.auth.mfa.getAuthenticatorAssuranceLevel();
  const redirectUrl = new URL(destination, request.nextUrl.origin);
  if (requiresMfa(assurance)) {
    redirectUrl.pathname = `/${safeLocale}/auth/mfa`;
    redirectUrl.search = "";
    redirectUrl.searchParams.set("next", destination);
  }

  return routeClient.applyTo(NextResponse.redirect(redirectUrl));
}
