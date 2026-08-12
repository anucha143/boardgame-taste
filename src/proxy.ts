import { NextRequest, NextResponse } from "next/server";
import { createServerClient } from "@supabase/ssr";

import { DEFAULT_LOCALE, isLocale } from "@/i18n";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";
import type { Database } from "@/types/database.generated";

async function refreshSupabaseSession(
  request: NextRequest,
  response: NextResponse,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (process.env.APP_DATA_MODE !== "supabase" || !url || !key) {
    return {
      response,
      signedIn: false,
      mfaRequired: false,
      enabled: false,
    };
  }

  const supabase = createServerClient<Database>(url, key, {
    cookies: {
      getAll: () => request.cookies.getAll(),
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) =>
          request.cookies.set(name, value),
        );
        cookiesToSet.forEach(({ name, value, options }) =>
          response.cookies.set(name, value, options),
        );
      },
    },
  });

  // getClaims validates cached signing keys and refreshes an expired session.
  // Do not add code between client creation and this call.
  const { data, error } = await supabase.auth.getClaims();
  const signedIn = !error && Boolean(data?.claims?.sub);
  let mfaRequired = false;
  if (signedIn) {
    const assurance = await getFreshAuthenticatorAssurance(supabase.auth);
    mfaRequired = requiresMfa(assurance);
  }
  return {
    response,
    signedIn,
    mfaRequired,
    enabled: true,
  };
}

const PROTECTED_SEGMENTS = new Set([
  "home",
  "library",
  "plays",
  "recommendations",
  "profile",
  "settings",
  "onboarding",
  "moderation",
]);

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const firstSegment = pathname.split("/")[1];

  if (isLocale(firstSegment)) {
    const response = NextResponse.next();
    const refreshed = await refreshSupabaseSession(request, response);
    const pageSegment = pathname.split("/")[2] ?? "";
    if (
      refreshed.enabled &&
      !refreshed.signedIn &&
      PROTECTED_SEGMENTS.has(pageSegment)
    ) {
      const signInUrl = request.nextUrl.clone();
      signInUrl.pathname = `/${firstSegment}/auth/sign-in`;
      signInUrl.search = "";
      signInUrl.searchParams.set(
        "next",
        `${pathname}${request.nextUrl.search}`,
      );
      const redirect = NextResponse.redirect(signInUrl);
      refreshed.response.cookies
        .getAll()
        .forEach((cookie) =>
          redirect.cookies.set(cookie.name, cookie.value, cookie),
        );
      return redirect;
    }
    if (
      refreshed.enabled &&
      refreshed.signedIn &&
      refreshed.mfaRequired &&
      PROTECTED_SEGMENTS.has(pageSegment)
    ) {
      const mfaUrl = request.nextUrl.clone();
      mfaUrl.pathname = `/${firstSegment}/auth/mfa`;
      mfaUrl.search = "";
      mfaUrl.searchParams.set("next", `${pathname}${request.nextUrl.search}`);
      const redirect = NextResponse.redirect(mfaUrl);
      refreshed.response.cookies
        .getAll()
        .forEach((cookie) =>
          redirect.cookies.set(cookie.name, cookie.value, cookie),
        );
      return redirect;
    }
    return refreshed.response;
  }

  const redirectUrl = request.nextUrl.clone();
  const pathWithoutLegacyLocale =
    firstSegment === "th" ? pathname.replace(/^\/th(?=\/|$)/, "") : pathname;
  redirectUrl.pathname = `/${DEFAULT_LOCALE}${pathWithoutLegacyLocale === "/" ? "" : pathWithoutLegacyLocale}`;
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: [
    "/((?!api|game-sitemaps(?:/|$)|_next/static|_next/image|favicon.ico|.*\\..*).*)",
  ],
};
