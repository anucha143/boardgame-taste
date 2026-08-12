import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";
import { env } from "@/lib/env";
import { NO_INDEX_ROBOTS } from "@/lib/seo";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

import { ModerationClient } from "./moderation-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? {
        title: getMessages(locale).moderation.queueTitle,
        robots: NO_INDEX_ROBOTS,
      }
    : {};
}

export default async function ModerationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (env.APP_DATA_MODE === "supabase") {
    const auth = await getAuthenticatedUser();
    if (!auth) notFound();
    const role = await auth.supabase.rpc("is_moderator");
    if (role.error || role.data !== true) notFound();
  }
  const m = getMessages(locale);
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-5xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader
          title={m.moderation.queueTitle}
          description={m.moderation.auditLog}
        />
        <ModerationClient locale={locale} dataMode={env.APP_DATA_MODE} />
      </main>
    </MemberShell>
  );
}
