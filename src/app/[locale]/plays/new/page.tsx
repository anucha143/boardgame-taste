import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";
import { NO_INDEX_ROBOTS } from "@/lib/seo";
import { getCatalogService } from "@/modules/catalog/runtime.server";

import { PlayForm } from "./play-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).play.newTitle, robots: NO_INDEX_ROBOTS }
    : {};
}

export default async function NewPlayPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ game?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const m = getMessages(locale);
  const initialGameId =
    query.game && /^\d+$/.test(query.game) ? Number(query.game) : undefined;
  const initialGame = initialGameId
    ? await getCatalogService()
        .getGame({ bggId: initialGameId })
        .then(({ data }) => ({
          bggId: data.bggId,
          title: data.primaryName,
          year: data.yearPublished,
        }))
        .catch(() => undefined)
    : undefined;
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader
          title={m.play.newTitle}
          description={m.play.emptyDescription}
        />
        <PlayForm
          locale={locale}
          initialGameId={initialGameId}
          initialGame={initialGame}
        />
      </main>
    </MemberShell>
  );
}
