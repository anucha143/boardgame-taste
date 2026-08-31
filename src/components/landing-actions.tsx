"use client";

import { ArrowRight, Compass, UserRound } from "lucide-react";
import Link from "next/link";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function LandingActions({
  locale,
  staticFallback = false,
}: {
  locale: Locale;
  staticFallback?: boolean;
}) {
  const m = getMessages(locale);
  const { authenticated, dataMode, hydrated } = useDemoStore();
  const signedIn = !staticFallback && (dataMode === "fixture" || authenticated);

  return (
    <div className="mt-9 flex min-h-13 flex-col gap-3 sm:flex-row">
      <Link
        href={localizedPath(locale, "/discover")}
        className="bg-brand hover:bg-brand-hover hover:shadow-card focus-visible:outline-brand inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl px-6 text-base font-bold text-white shadow-sm transition-[transform,box-shadow,background-color] hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transform-none"
      >
        <Compass aria-hidden="true" className="size-5" />
        {m.landing.secondaryCta}
      </Link>
      {!staticFallback && dataMode === "supabase" && !hydrated ? (
        <span
          aria-hidden="true"
          className="bg-surface-strong min-h-13 w-full animate-pulse rounded-2xl motion-reduce:animate-none sm:w-48"
        />
      ) : (
        <Link
          href={localizedPath(locale, signedIn ? "/profile" : "/auth/sign-up")}
          className="border-strong bg-surface text-ink hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-13 items-center justify-center gap-2 rounded-2xl border px-6 text-base font-bold shadow-xs transition-colors focus-visible:outline-3 focus-visible:outline-offset-3"
        >
          {signedIn ? m.navigation.profile : m.landing.primaryCta}
          {signedIn ? (
            <UserRound aria-hidden="true" className="size-5" />
          ) : (
            <ArrowRight aria-hidden="true" className="size-5" />
          )}
        </Link>
      )}
    </div>
  );
}
