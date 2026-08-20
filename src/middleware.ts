import { createServerClient } from "@supabase/ssr";
import { NextRequest, NextResponse } from "next/server";

import { DEFAULT_LOCALE, isLocale } from "@/i18n";
import type { Database } from "@/types/database.generated";

/**
 * Refresh the cookie-backed Supabase session at the network boundary. This is
 * deliberately not an authorization check: protected pages and APIs validate
 * identity and MFA again inside their server boundary.
 */
async function refreshSupabaseSession(
  request: NextRequest,
  response: NextResponse,
) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (process.env.APP_DATA_MODE !== "supabase" || !url || !key) {
    return response;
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

  // Supabase requires getClaims immediately after client creation so an
  // expired access token can refresh and copy its cookies to this response.
  await supabase.auth.getClaims();
  return response;
}

export async function middleware(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const firstSegment = pathname.split("/")[1];

  if (isLocale(firstSegment)) {
    return refreshSupabaseSession(request, NextResponse.next());
  }

  const redirectUrl = request.nextUrl.clone();
  const pathWithoutLegacyLocale =
    firstSegment === "th" ? pathname.replace(/^\/th(?=\/|$)/, "") : pathname;
  redirectUrl.pathname = `/${DEFAULT_LOCALE}${pathWithoutLegacyLocale === "/" ? "" : pathWithoutLegacyLocale}`;
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
