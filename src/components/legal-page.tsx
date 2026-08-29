import Link from "next/link";

import { SiteHeader } from "@/components/site-header";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { env } from "@/lib/env";

export interface LegalSection {
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export function LegalPage({
  locale,
  title,
  summary,
  sections,
}: {
  locale: Locale;
  title: string;
  summary: string;
  sections: LegalSection[];
}) {
  const m = getMessages(locale);
  return (
    <>
      <SiteHeader
        locale={locale}
        staticFallback={process.env.STATIC_SHELL_BUILD === "1"}
      />
      <main
        id="main-content"
        className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <header className="border-line border-b pb-8">
          <p className="text-brand text-sm font-black uppercase">
            BoardgameTaste
          </p>
          <h1 className="mt-3 text-4xl font-black tracking-[-0.055em] text-balance sm:text-6xl">
            {title}
          </h1>
          <p className="text-muted mt-5 max-w-3xl text-lg leading-8 text-pretty">
            {summary}
          </p>
          <p className="text-subtle mt-4 text-sm font-semibold">
            {m.legal.lastUpdated.replace("{date}", "12 July 2026")}
          </p>
        </header>
        <div className="mt-10 grid gap-10">
          {sections.map((section) => (
            <section key={section.title}>
              <h2 className="text-2xl font-black tracking-[-0.03em]">
                {section.title}
              </h2>
              <div className="text-muted mt-3 grid gap-3 leading-8 text-pretty">
                {section.paragraphs.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>
              {section.bullets && (
                <ul className="text-muted mt-4 grid gap-2 pl-5 leading-7">
                  {section.bullets.map((item) => (
                    <li key={item} className="list-disc pl-1">
                      {item}
                    </li>
                  ))}
                </ul>
              )}
            </section>
          ))}
        </div>
      </main>
      <footer className="border-line bg-surface border-t">
        <div className="text-muted mx-auto flex max-w-4xl flex-wrap gap-x-6 gap-y-2 px-4 py-7 text-sm font-semibold sm:px-6 lg:px-8">
          <Link
            href={localizedPath(locale, "/terms")}
            className="hover:text-ink min-h-11 content-center"
          >
            {m.legal.terms}
          </Link>
          <Link
            href={localizedPath(locale, "/privacy")}
            className="hover:text-ink min-h-11 content-center"
          >
            {m.legal.privacy}
          </Link>
          <Link
            href={localizedPath(locale, "/community-guidelines")}
            className="hover:text-ink min-h-11 content-center"
          >
            {m.legal.communityGuidelines}
          </Link>
          <Link
            href={localizedPath(locale, "/data-sources")}
            className="hover:text-ink min-h-11 content-center"
          >
            {m.legal.dataSource}
          </Link>
          {env.NEXT_PUBLIC_SUPPORT_EMAIL && (
            <a
              href={`mailto:${env.NEXT_PUBLIC_SUPPORT_EMAIL}?subject=${encodeURIComponent("BoardgameTaste moderation appeal")}`}
              className="hover:text-ink min-h-11 content-center"
            >
              {m.moderation.appealLink}
            </a>
          )}
        </div>
      </footer>
    </>
  );
}
