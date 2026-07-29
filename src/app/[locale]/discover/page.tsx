import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";

import { DiscoverClient } from "./discover-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  return { title: getMessages(locale).search.title };
}

export default async function DiscoverPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ category?: string; mechanic?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const initialCategory = safeTaxonomy(query.category);
  const initialMechanic = safeTaxonomy(query.mechanic);
  const m = getMessages(locale);
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader title={m.search.title} description={m.search.description} />
        <DiscoverClient
          locale={locale}
          initialCategory={initialCategory}
          initialMechanic={initialMechanic}
        />
      </main>
    </MemberShell>
  );
}

function safeTaxonomy(value: string | undefined) {
  const normalized = value?.trim();
  return normalized && normalized.length <= 300 ? normalized : "any";
}
