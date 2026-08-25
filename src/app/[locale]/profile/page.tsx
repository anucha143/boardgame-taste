import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { getMessages, isLocale } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { ProfileClient } from "./profile-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).profile.title, robots: { index: false } }
    : {};
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  if (process.env.STATIC_SHELL_BUILD === "1") {
    return (
      <MemberStaticPlaceholder
        locale={locale}
        route="profile"
        title={getMessages(locale).profile.title}
      />
    );
  }
  await requireProtectedPage(locale, `/${locale}/profile`);
  return (
    <MemberShell locale={locale}>
      <main id="main-content">
        <ProfileClient locale={locale} />
      </main>
    </MemberShell>
  );
}
