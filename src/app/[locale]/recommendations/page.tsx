import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { RecommendationsClient } from "./recommendations-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).recommendations.title }
    : {};
}

export default async function RecommendationsPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  await requireProtectedPage(locale, `/${locale}/recommendations`);
  const m = getMessages(locale);
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader
          title={m.recommendations.title}
          description={m.recommendations.description}
        />
        <RecommendationsClient locale={locale} />
      </main>
    </MemberShell>
  );
}
