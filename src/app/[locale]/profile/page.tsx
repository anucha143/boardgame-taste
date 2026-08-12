import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale } from "@/i18n";
import { NO_INDEX_ROBOTS } from "@/lib/seo";

import { ProfileClient } from "./profile-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).profile.title, robots: NO_INDEX_ROBOTS }
    : {};
}

export default async function ProfilePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <MemberShell locale={locale}>
      <main id="main-content">
        <ProfileClient locale={locale} />
      </main>
    </MemberShell>
  );
}
