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
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const m = getMessages(locale);
  return (
    <MemberShell locale={locale}>
      <main id="main-content" className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8">
        <PageHeader title={m.search.title} description={m.search.description} />
        <DiscoverClient locale={locale} />
      </main>
    </MemberShell>
  );
}
