"use client";

import { ArrowRight, BookHeart, CircleUserRound, Search } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { CurrentUserAvatar } from "@/components/current-user-avatar";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function SiteHeader({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const { authenticated, dataMode, hydrated, profile } = useDemoStore();
  const signedIn = dataMode === "fixture" || authenticated;
  return (
    <header className="border-line/80 bg-canvas/95 relative z-20 border-b">
      <div className="mx-auto flex min-h-18 max-w-7xl flex-wrap items-center justify-between gap-3 px-4 py-2 sm:px-6 lg:px-8">
        <Brand locale={locale} />
        <nav
          aria-label={messages.navigation.mainMenu}
          className="hidden items-center gap-1 md:flex"
        >
          <Link
            href={localizedPath(locale, "/discover")}
            className="text-muted hover:bg-surface hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold focus-visible:outline-3"
          >
            <Search aria-hidden="true" className="size-4" />
            {messages.navigation.discover}
          </Link>
          <Link
            href={localizedPath(locale, "/data-sources")}
            className="text-muted hover:bg-surface hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-semibold focus-visible:outline-3"
          >
            {messages.legal.dataSource}
          </Link>
          {hydrated && signedIn && (
            <Link
              href={localizedPath(locale, "/library")}
              className="text-muted hover:bg-surface hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold focus-visible:outline-3"
            >
              <BookHeart aria-hidden="true" className="size-4" />
              {messages.navigation.myGames}
            </Link>
          )}
        </nav>
        <div className="flex items-center gap-2">
          {dataMode === "supabase" && !hydrated ? (
            <>
              <span
                aria-hidden="true"
                className="bg-surface-strong hidden h-11 w-18 animate-pulse rounded-xl motion-reduce:animate-none sm:block"
              />
              <span
                aria-hidden="true"
                className="bg-surface-strong size-11 animate-pulse rounded-full motion-reduce:animate-none"
              />
            </>
          ) : signedIn ? (
            <>
              <Link
                href={localizedPath(locale, "/home")}
                className="text-ink hover:bg-surface focus-visible:outline-brand hidden min-h-11 items-center rounded-xl px-3.5 text-sm font-bold focus-visible:outline-3 sm:inline-flex"
              >
                {messages.navigation.home}
              </Link>
              <Link
                href={localizedPath(locale, "/profile")}
                aria-label={messages.navigation.profile}
                className="hover:ring-brand/25 focus-visible:outline-brand rounded-full hover:ring-3 focus-visible:outline-3 focus-visible:outline-offset-2"
              >
                <CurrentUserAvatar
                  authenticated={authenticated}
                  dataMode={dataMode}
                  displayName={profile.displayName}
                  hydrated={hydrated}
                />
              </Link>
            </>
          ) : (
            <>
              <Link
                href={localizedPath(locale, "/auth/sign-in")}
                className="text-ink hover:bg-surface hidden min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-bold sm:inline-flex"
              >
                <CircleUserRound aria-hidden="true" className="size-4" />
                {messages.navigation.signIn}
              </Link>
              <Link
                href={localizedPath(locale, "/auth/sign-up")}
                aria-label={messages.navigation.signUp}
                className="bg-ink text-canvas focus-visible:outline-brand inline-flex size-11 min-h-11 items-center justify-center gap-2 rounded-xl p-0 text-sm font-bold shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transform-none sm:h-auto sm:w-auto sm:px-4"
              >
                <span className="hidden sm:inline">
                  {messages.navigation.signUp}
                </span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
