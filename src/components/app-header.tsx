"use client";

import {
  ArrowRight,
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

import { AccountMenu } from "@/components/account-menu";
import { Brand } from "@/components/brand";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";

type HeaderMode = "auto" | "member";

interface HeaderNavItem {
  path: string;
  label: string;
  icon: typeof Home;
  exact?: boolean;
}

function isActive(pathname: string, href: string, exact?: boolean) {
  return exact
    ? pathname === href
    : pathname === href || pathname.startsWith(`${href}/`);
}

export function AppHeader({
  locale,
  mode = "auto",
  action,
  showLogPlay = true,
  forcePublic = false,
}: {
  locale: Locale;
  mode?: HeaderMode;
  action?: ReactNode;
  showLogPlay?: boolean;
  forcePublic?: boolean;
}) {
  const pathname = usePathname();
  const m = getMessages(locale);
  const { authenticated, dataMode, hydrated } = useDemoStore();
  const signedIn =
    !forcePublic && (dataMode === "fixture" || (hydrated && authenticated));
  const showMemberNavigation = mode === "member" || signedIn;

  const memberNavigation: HeaderNavItem[] = [
    {
      path: "/home",
      label: m.navigation.home,
      icon: Home,
      exact: true,
    },
    { path: "/discover", label: m.navigation.discover, icon: Search },
    { path: "/library", label: m.navigation.myGames, icon: BookHeart },
    {
      path: "/recommendations",
      label: m.navigation.recommendations,
      icon: Compass,
    },
  ];
  const publicNavigation: HeaderNavItem[] = [
    { path: "/discover", label: m.navigation.discover, icon: Search },
    { path: "/data-sources", label: m.legal.dataSource, icon: BookHeart },
  ];
  const navigation = showMemberNavigation ? memberNavigation : publicNavigation;

  return (
    <header className="border-line bg-canvas/95 sticky top-0 z-30 border-b backdrop-blur-sm">
      <div className="mx-auto flex min-h-17 max-w-7xl flex-wrap items-center gap-4 px-4 py-2 sm:px-6 lg:px-8">
        <Brand locale={locale} />
        <nav
          aria-label={m.navigation.mainMenu}
          className="ml-5 hidden shrink-0 items-center gap-1 lg:flex"
        >
          {navigation.map(({ path, label, icon: Icon, exact }) => {
            const href = localizedPath(locale, path);
            const active =
              showMemberNavigation && isActive(pathname, href, exact);
            return (
              <Link
                key={path}
                href={href}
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
          {action}
          {showMemberNavigation && showLogPlay ? (
            <Link
              href={localizedPath(locale, "/plays/new")}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-brand hidden min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 sm:inline-flex"
            >
              <Plus aria-hidden="true" className="size-4" />
              {m.navigation.logPlay}
            </Link>
          ) : null}
          {dataMode === "supabase" && !hydrated ? (
            <span
              aria-hidden="true"
              className="bg-surface-strong size-11 animate-pulse rounded-full motion-reduce:animate-none"
            />
          ) : signedIn ? (
            <AccountMenu locale={locale} />
          ) : (
            <>
              <Link
                href={localizedPath(locale, "/auth/sign-in")}
                className="text-ink hover:bg-surface focus-visible:outline-brand hidden min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-bold focus-visible:outline-3 sm:inline-flex"
              >
                <CircleUserRound aria-hidden="true" className="size-4" />
                {m.navigation.signIn}
              </Link>
              <Link
                href={localizedPath(locale, "/auth/sign-up")}
                aria-label={m.navigation.signUp}
                className="bg-ink text-canvas focus-visible:outline-brand inline-flex size-11 min-h-11 items-center justify-center gap-2 rounded-xl p-0 text-sm font-bold shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-3 motion-reduce:transform-none sm:h-auto sm:w-auto sm:px-4"
              >
                <span className="hidden sm:inline">{m.navigation.signUp}</span>
                <ArrowRight aria-hidden="true" className="size-4" />
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
