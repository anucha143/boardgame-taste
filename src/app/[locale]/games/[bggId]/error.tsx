"use client";

import { TriangleAlert } from "lucide-react";
import Link from "next/link";
import { useParams } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale, localizedPath } from "@/i18n";

export default function GameDetailError({ reset }: { reset: () => void }) {
  const params = useParams<{ locale: string }>();
  const locale = isLocale(params.locale) ? params.locale : "en";
  const m = getMessages(locale);

  return (
    <MemberShell locale={locale} requireAuth={false}>
      <main
        id="main-content"
        className="mx-auto flex max-w-3xl px-4 py-12 sm:px-6 sm:py-20"
      >
        <section className="border-warning-strong/30 bg-warning-soft w-full rounded-3xl border p-6 sm:p-9">
          <span className="bg-canvas text-warning-ink grid size-12 place-items-center rounded-2xl">
            <TriangleAlert aria-hidden="true" className="size-6" />
          </span>
          <h1 className="mt-5 text-3xl font-black text-balance">
            {m.game.detailsUnavailableTitle}
          </h1>
          <p className="text-warning-ink/80 mt-3 max-w-xl leading-7 text-pretty">
            {m.game.metadataUnavailable} {m.search.unavailableDescription}
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={reset}
              className="bg-warning-ink focus-visible:outline-brand min-h-11 rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              {m.common.actions.retry}
            </button>
            <Link
              href={localizedPath(locale, "/discover")}
              className="border-warning-strong/40 bg-canvas text-ink hover:border-brand focus-visible:outline-brand inline-flex min-h-11 items-center rounded-xl border px-4 font-bold focus-visible:outline-3"
            >
              {m.navigation.discover}
            </Link>
            <Link
              href={localizedPath(locale, "/library")}
              className="text-warning-ink hover:bg-canvas focus-visible:outline-brand inline-flex min-h-11 items-center rounded-xl px-4 font-bold focus-visible:outline-3"
            >
              {m.navigation.myGames}
            </Link>
          </div>
        </section>
      </main>
    </MemberShell>
  );
}
