import type { Metadata } from "next";
import { publicPageMetadata } from "@/lib/seo";
import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal-page";
import { getLegalDocuments } from "@/content/legal";
import { isLocale } from "@/i18n";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const document = getLegalDocuments().guidelines;
  return publicPageMetadata({
    locale,
    path: "/community-guidelines",
    title: document.title,
    description: document.summary,
  });
}

export default async function GuidelinesPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const document = getLegalDocuments().guidelines;
  return <LegalPage locale={locale} {...document} />;
}
