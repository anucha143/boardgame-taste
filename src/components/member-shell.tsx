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
import { LanguageSwitcher } from "@/components/language-switcher";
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
  return exact ? pathname === href : pathname === href || pathname.startsWith(`${href}/`);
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
  const { profile } = useDemoStore();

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
      href: localizedPath(locale, "/profile"),
      label: m.navigation.profile,
      icon: CircleUserRound,
    },
  ];

  return (
    <div className="min-h-dvh bg-canvas pb-[calc(5.5rem+env(safe-area-inset-bottom))] lg:pb-0">
      <header className="sticky top-0 z-30 border-b border-line bg-canvas/95 backdrop-blur-sm">
        <div className="mx-auto flex min-h-17 max-w-7xl items-center gap-4 px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
          <nav
            aria-label={m.navigation.mainMenu}
            className="ml-5 hidden items-center gap-1 lg:flex"
          >
            {primaryNav.map(({ href, label, icon: Icon, exact }) => {
              const active = isActive(pathname, href, exact);
              return (
                <Link
                  key={href}
                  href={href as never}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-brand",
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
          <div className="ml-auto flex items-center gap-2">
            <Link
              href={localizedPath(locale, "/plays/new")}
              className="hidden min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand sm:inline-flex"
            >
              <Plus aria-hidden="true" className="size-4" />
              {m.navigation.logPlay}
            </Link>
            <LanguageSwitcher locale={locale} />
            <Link
              href={localizedPath(locale, "/profile")}
              className="grid size-11 place-items-center rounded-full border border-line bg-accent-soft text-sm font-black text-accent hover:border-accent focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
              aria-label={m.navigation.profile}
            >
              {profile.displayName.slice(0, 2).toLocaleUpperCase()}
            </Link>
          </div>
        </div>
      </header>

      {children}

      <nav
        aria-label={m.navigation.mobileMenu}
        className="fixed inset-x-0 bottom-0 z-40 border-t border-line bg-surface/98 pb-[env(safe-area-inset-bottom)] shadow-[0_-8px_28px_rgb(23_35_30_/_0.08)] lg:hidden"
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
                  "relative flex min-h-16 flex-col items-center justify-center gap-1 rounded-xl px-1 text-[0.68rem] font-bold focus-visible:outline-3 focus-visible:outline-brand",
                  active ? "text-brand" : "text-muted",
                )}
              >
                <span
                  className={cn(
                    "grid size-8 place-items-center rounded-xl",
                    active && !central && "bg-brand-soft",
                    central &&
                      "-mt-4 size-11 rounded-full bg-brand text-white shadow-md",
                  )}
                >
                  <Icon
                    aria-hidden="true"
                    className={central ? "size-6" : "size-5"}
                    strokeWidth={active ? 2.5 : 2}
                  />
                </span>
                <span className="max-w-full truncate">{label}</span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
