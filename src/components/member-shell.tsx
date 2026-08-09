"use client";

import {
  BookHeart,
  CircleUserRound,
  Compass,
  Home,
  Plus,
  Search,
} from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import type { ReactNode } from "react";

import { Brand } from "@/components/brand";
import { CurrentUserAvatar } from "@/components/current-user-avatar";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";

interface NavItem {
  href: string;
  label: string;
  icon: typeof Home;
  exact?: boolean;
}

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function MemberShell({
  locale,
  children,
}: {
  locale: Locale;
  children: ReactNode;
}) {
  const pathname = usePathname();
  const m = getMessages(locale);
  const { profile, dataMode, authenticated, hydrated, syncStatus, retrySync } =
    useDemoStore();
  const signedIn = dataMode === "fixture" || authenticated;

  const primaryNav: NavItem[] = [
    {
      href: localizedPath(locale, "/home"),
      label: m.navigation.home,
      icon: Home,
      exact: true,
    },
    {
      href: localizedPath(locale, "/discover"),
      label: m.navigation.discover,
      icon: Search,
    },
    {
      href: localizedPath(locale, "/library"),
      label: m.navigation.myGames,
      icon: BookHeart,
    },
    {
      href: localizedPath(locale, "/recommendations"),
      label: m.navigation.recommendations,
      icon: Compass,
    },
  ];

  const mobileNav: NavItem[] = [
    primaryNav[0]!,
    primaryNav[1]!,
    {
      href: localizedPath(locale, "/plays/new"),
      label: m.navigation.logPlay,
      icon: Plus,
    },
    primaryNav[2]!,
    {
      href: signedIn
        ? localizedPath(locale, "/profile")
        : localizedPath(locale, "/auth/sign-in"),
      label: signedIn ? m.navigation.profile : m.navigation.signIn,
      icon: CircleUserRound,
    },
  ];

  return (
    <div className="bg-canvas min-h-dvh pb-[calc(5.75rem+env(safe-area-inset-bottom))] lg:pb-0">
      <header className="border-line bg-canvas/95 sticky top-0 z-30 border-b backdrop-blur-sm">
        <div className="mx-auto flex min-h-17 max-w-7xl flex-wrap items-center gap-4 px-4 py-2 sm:px-6 lg:px-8">
          <Brand locale={locale} />
          <nav
            aria-label={m.navigation.mainMenu}
            className="ml-5 hidden shrink-0 items-center gap-1 lg:flex"
          >
            {primaryNav.map(({ href, label, icon: Icon, exact }) => {
              const active = isActive(pathname, href, exact);
              return (
                <Link
                  key={href}
                  href={href as never}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-bold whitespace-nowrap transition-colors focus-visible:outline-3",
                    active
                      ? "bg-brand-soft text-brand-ink"
                      : "text-muted hover:bg-surface hover:text-ink",
                  )}
                >
                  <Icon aria-hidden="true" className="size-4" />
                  {label}
                </Link>
              );
            })}
          </nav>
          <div className="ml-auto flex shrink-0 items-center gap-2">
            <Link
              href={localizedPath(locale, "/plays/new")}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-brand hidden min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 sm:inline-flex"
            >
              <Plus aria-hidden="true" className="size-4" />
              {m.navigation.logPlay}
            </Link>
            {dataMode === "supabase" && !hydrated ? (
              <span
                aria-hidden="true"
                className="bg-surface-strong size-11 animate-pulse rounded-full motion-reduce:animate-none"
              />
            ) : signedIn ? (
              <Link
                href={localizedPath(locale, "/profile")}
                className="hover:ring-brand/25 focus-visible:outline-brand rounded-full hover:ring-3 focus-visible:outline-3 focus-visible:outline-offset-2"
                aria-label={m.navigation.profile}
              >
                <CurrentUserAvatar
                  authenticated={authenticated}
                  dataMode={dataMode}
                  displayName={profile.displayName}
                  hydrated={hydrated}
                />
              </Link>
            ) : (
              <Link
                href={localizedPath(locale, "/auth/sign-in")}
                className="text-ink hover:bg-surface focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-bold focus-visible:outline-3"
              >
                <CircleUserRound aria-hidden="true" className="size-5" />
                <span className="hidden sm:inline">{m.navigation.signIn}</span>
              </Link>
            )}
          </div>
        </div>
      </header>

      {dataMode === "supabase" && authenticated && syncStatus === "error" && (
        <div
          role="alert"
          className="border-warning-strong/30 bg-warning-soft text-warning-ink border-b px-4 py-2.5"
        >
          <div className="mx-auto flex max-w-7xl items-center justify-between gap-3 text-sm font-semibold">
            <span>{m.common.states.error}</span>
            <button
              type="button"
              onClick={retrySync}
              className="focus-visible:outline-brand min-h-10 rounded-xl px-3 font-bold hover:bg-white/50 focus-visible:outline-3"
            >
              {m.common.actions.retry}
            </button>
          </div>
        </div>
      )}

      {children}

      <nav
        aria-label={m.navigation.mobileMenu}
        className="border-line bg-surface fixed inset-x-0 bottom-0 z-40 border-t pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_rgb(23_35_30_/_0.08)] lg:hidden"
      >
        <div className="mx-auto grid max-w-lg grid-cols-5 px-1.5 pt-1.5">
          {mobileNav.map(({ href, label, icon: Icon, exact }, index) => {
            const active = isActive(pathname, href, exact);
            const central = index === 2;
            return (
              <Link
                key={href}
                href={href as never}
                aria-current={active ? "page" : undefined}
                className={cn(
                  "focus-visible:outline-brand relative flex min-h-17 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-bold focus-visible:outline-3",
                  active ? "text-brand" : "text-muted",
                )}
              >
                <span
                  className={cn(
                    "grid size-8 place-items-center rounded-xl",
                    active && !central && "bg-brand-soft",
                    central &&
                      "bg-brand -mt-4 size-11 rounded-full text-white shadow-md",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={central ? "size-6" : "size-5"}
                    strokeWidth={active ? 2.5 : 2}
                  />
                </span>
                <span className="line-clamp-2 min-h-6 max-w-full text-center leading-3">
                  {label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
