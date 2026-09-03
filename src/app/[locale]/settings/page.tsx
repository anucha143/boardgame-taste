import { getSettingsMessages } from "@/i18n/messages/settings";
import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { PageHeader } from "@/components/page-header";
import { AccountDeletionPendingClient } from "@/components/account-deletion-pending-client";
import { SiteHeader } from "@/components/site-header";
import { isLocale } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { SettingsClient, type SettingsSection } from "./settings-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getSettingsMessages(locale).title, robots: { index: false } }
    : {};
}

export default async function SettingsPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ section?: string; deletion?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const settingsMessages = getSettingsMessages(locale);
  if (process.env.STATIC_SHELL_BUILD === "1") {
    return (
      <MemberStaticPlaceholder
        locale={locale}
        route="settings"
        title={settingsMessages.title}
      />
    );
  }
  const query = await searchParams;
  if (query.deletion === "pending") {
    return (
      <>
        <SiteHeader locale={locale} />
        <AccountDeletionPendingClient locale={locale} />
      </>
    );
  }
  const requestedSection = query.section;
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
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-6xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader title={settingsMessages.title} />
        <SettingsClient locale={locale} initialSection={initialSection} />
      </main>
    </MemberShell>
  );
}
