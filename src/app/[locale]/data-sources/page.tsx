import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { LegalPage } from "@/components/legal-page";
import { getLegalDocuments } from "@/content/legal";
import { isLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const document = getLegalDocuments().sources;
  return buildPublicMetadata({
    title: document.title,
    description: document.summary,
    path: `/${locale}/data-sources`,
  });
}

export default async function SourcesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return <LegalPage locale={locale} {...getLegalDocuments().sources} />;
}
