import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { SettingsClient, type SettingsSection } from "./settings-client";

export const dynamic = "force-dynamic";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).settings.title, robots: { index: false } }
    : {};
}

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ section?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const requestedSection = (await searchParams).section;
  const initialSection: SettingsSection =
    requestedSection === "preferences" ||
    requestedSection === "privacy" ||
    requestedSection === "account"
      ? requestedSection
      : "profile";
  await requireProtectedPage(
    locale,
    `/${locale}/settings?section=${initialSection}`,
  );
  const m = getMessages(locale);
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader title={m.settings.title} />
        <SettingsClient locale={locale} initialSection={initialSection} />
      </main>
    </MemberShell>
  );
}
