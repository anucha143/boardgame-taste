import { NextRequest, NextResponse } from "next/server";

import {
  DEFAULT_LOCALE,
  LOCALE_COOKIE_NAME,
  isLocale,
} from "@/i18n";

function preferredLocale(request: NextRequest) {
  const saved = request.cookies.get(LOCALE_COOKIE_NAME)?.value;
  if (isLocale(saved)) return saved;

  const accepted = request.headers.get("accept-language")?.toLowerCase() ?? "";
  for (const item of accepted.split(",")) {
    const language = item.trim().split(";")[0]?.split("-")[0];
    if (isLocale(language)) return language;
  }

  return DEFAULT_LOCALE;
}

export function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const firstSegment = pathname.split("/")[1];

  if (isLocale(firstSegment)) {
    const response = NextResponse.next();
    response.cookies.set(LOCALE_COOKIE_NAME, firstSegment, {
      path: "/",
      maxAge: 60 * 60 * 24 * 365,
      sameSite: "lax",
    });
    return response;
  }

  const locale = preferredLocale(request);
  const redirectUrl = request.nextUrl.clone();
  redirectUrl.pathname = `/${locale}${pathname === "/" ? "" : pathname}`;
  return NextResponse.redirect(redirectUrl);
}

export const config = {
  matcher: ["/((?!api|_next/static|_next/image|favicon.ico|.*\\..*).*)"],
};
