import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthLayout } from "@/components/auth-layout";
import { getMessages, isLocale } from "@/i18n";
import { NO_INDEX_ROBOTS } from "@/lib/seo";

import { MfaChallengeForm } from "./mfa-challenge-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).mfa.challengeTitle, robots: NO_INDEX_ROBOTS }
    : {};
}

export default async function MfaPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const next =
    query.next?.startsWith(`/${locale}/`) && !query.next.startsWith("//")
      ? query.next
      : undefined;
  return (
    <AuthLayout locale={locale}>
      <MfaChallengeForm locale={locale} next={next} />
    </AuthLayout>
  );
}
