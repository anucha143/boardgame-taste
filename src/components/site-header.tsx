import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { LanguageSwitcher } from "@/components/language-switcher";
import { getMessages, localizedPath, type Locale } from "@/i18n";

export function SiteHeader({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  return (
    <header className="relative z-20 border-b border-line/80 bg-canvas/95">
      <div className="mx-auto flex min-h-18 max-w-7xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
        <Brand locale={locale} />
        <nav
          aria-label={messages.navigation.mainMenu}
          className="hidden items-center gap-1 md:flex"
        >
          <Link
            href={localizedPath(locale, "/discover")}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3.5 text-sm font-semibold text-muted hover:bg-surface hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
          >
            <Search aria-hidden="true" className="size-4" />
            {messages.navigation.discover}
          </Link>
          <Link
            href={localizedPath(locale, "/data-sources")}
            className="inline-flex min-h-11 items-center rounded-xl px-3.5 text-sm font-semibold text-muted hover:bg-surface hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
          >
            {messages.legal.dataSource}
          </Link>
        </nav>
        <div className="flex items-center gap-2">
          <LanguageSwitcher locale={locale} />
          <Link
            href={localizedPath(locale, "/auth/sign-in")}
            className="hidden min-h-11 items-center rounded-xl px-3.5 text-sm font-bold text-ink hover:bg-surface sm:inline-flex"
          >
            {messages.navigation.signIn}
          </Link>
          <Link
            href={localizedPath(locale, "/onboarding")}
            className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-ink px-4 text-sm font-bold text-canvas shadow-sm transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-3 focus-visible:outline-brand motion-reduce:transform-none"
          >
            <span className="hidden sm:inline">{messages.navigation.signUp}</span>
            <span className="sm:hidden">{messages.common.actions.continue}</span>
            <ArrowRight aria-hidden="true" className="size-4" />
          </Link>
        </div>
      </div>
    </header>
  );
}
