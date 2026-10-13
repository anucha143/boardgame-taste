import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";
import { env } from "@/lib/env";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { ModerationClient } from "./moderation-client";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ModerationPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const m = getMessages(locale);
  if (process.env.STATIC_SHELL_BUILD === "1") {
    return (
      <MemberStaticPlaceholder
        locale={locale}
        route="moderation"
        title={m.moderation.queueTitle}
        description={m.moderation.auditLog}
      />
    );
  }
  const access = await requireProtectedPage(locale, `/${locale}/moderation`);
  if (access.status === "authorized") {
    const role = await access.supabase.rpc("is_moderator");
    if (role.error || role.data !== true) notFound();
  }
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
