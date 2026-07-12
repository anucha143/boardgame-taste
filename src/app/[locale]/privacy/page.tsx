import { notFound } from "next/navigation";
import { LegalPage } from "@/components/legal-page";
import { getLegalDocuments } from "@/content/legal";
import { isLocale } from "@/i18n";

export default async function PrivacyPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const document = getLegalDocuments(locale).privacy;
  return <LegalPage locale={locale} {...document} />;
}
