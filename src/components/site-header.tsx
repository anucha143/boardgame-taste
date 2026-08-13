"use client";

import {
  ArrowRight,
  BookHeart,
  CircleUserRound,
  Compass,
  Home,
  Search,
} from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { AccountMenu } from "@/components/account-menu";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function SiteHeader({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const { authenticated, dataMode, hydrated } = useDemoStore();
  const signedIn = dataMode === "fixture" || authenticated;
  const navigation =
    hydrated && signedIn
      ? [
          { path: "/home", label: messages.navigation.home, icon: Home },
          {
            path: "/discover",
            label: messages.navigation.discover,
            icon: Search,
          },
          {
            path: "/library",
            label: messages.navigation.myGames,
            icon: BookHeart,
          },
          {
            path: "/recommendations",
            label: messages.navigation.recommendations,
            icon: Compass,
          },
        ]
      : [
          {
            path: "/discover",
            label: messages.navigation.discover,
            icon: Search,
          },
          {
            path: "/data-sources",
            label: messages.legal.dataSource,
            icon: BookHeart,
          },
        ];
  return (
    <header className="border-line bg-canvas/95 sticky top-0 z-30 border-b backdrop-blur-sm">
      <div className="mx-auto flex min-h-17 max-w-7xl flex-wrap items-center gap-4 px-4 py-2 sm:px-6 lg:px-8">
        <Brand locale={locale} />
        <nav
          aria-label={messages.navigation.mainMenu}
          className="ml-5 hidden shrink-0 items-center gap-1 lg:flex"
        >
          {navigation.map(({ path, label, icon: Icon }) => (
            <Link
              key={String(path)}
              href={localizedPath(locale, String(path))}
              className="text-muted hover:bg-surface hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-bold focus-visible:outline-3"
            >
              <Icon aria-hidden="true" className="size-4" />
              {label}
            </Link>
          ))}
        </nav>
        <div className="ml-auto flex shrink-0 items-center gap-2">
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
            <AccountMenu locale={locale} />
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
