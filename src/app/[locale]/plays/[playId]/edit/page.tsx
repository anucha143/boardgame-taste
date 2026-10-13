import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { EditPlayClient } from "./edit-play-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? {
        title: getMessages(locale).play.editTitle,
        robots: { index: false, follow: false },
      }
    : {};
}

export default async function EditPlayPage({
  params,
}: {
  params: Promise<{ locale: string; playId: string }>;
}) {
  const { locale, playId } = await params;
  if (!isLocale(locale) || !/^[a-zA-Z0-9-]{1,80}$/.test(playId)) notFound();
  await requireProtectedPage(locale, `/${locale}/plays/${playId}/edit`);
  const m = getMessages(locale);
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader
          title={m.play.editTitle}
          description={m.play.emptyDescription}
        />
        <EditPlayClient locale={locale} playId={playId} />
      </main>
    </MemberShell>
  );
}
