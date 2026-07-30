import { ArrowRight, Search } from "lucide-react";
import Link from "next/link";

import { Brand } from "@/components/brand";
import { getMessages, localizedPath, type Locale } from "@/i18n";

export function SiteHeader({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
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
        </nav>
        <div className="flex items-center gap-2">
          <Link
            href={localizedPath(locale, "/auth/sign-in")}
            className="text-ink hover:bg-surface hidden min-h-11 items-center rounded-xl px-3.5 text-sm font-bold sm:inline-flex"
          >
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
        </div>
      </div>
    </header>
  );
}
