import { Plus } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { HistoryClient } from "./history-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? {
        title: getMessages(locale).play.historyTitle,
        robots: { index: false, follow: false },
      }
    : {};
}

export default async function PlaysPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const m = getMessages(locale);
  if (process.env.STATIC_SHELL_BUILD === "1") {
    return (
      <MemberStaticPlaceholder
        locale={locale}
        route="plays"
        title={m.play.historyTitle}
        description={m.play.historyDescription}
      />
    );
  }
  await requireProtectedPage(locale, `/${locale}/plays`);
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader
          title={m.play.historyTitle}
          description={m.play.historyDescription}
          action={
            <Link
              href={localizedPath(locale, "/plays/new")}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              <Plus aria-hidden="true" className="size-4" />
              {m.play.newTitle}
            </Link>
          }
        />
        <HistoryClient locale={locale} />
      </main>
    </MemberShell>
  );
}
