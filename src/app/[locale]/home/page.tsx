import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale } from "@/i18n";
import { NO_INDEX_ROBOTS } from "@/lib/seo";

import { HomeClient } from "./home-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).navigation.home, robots: NO_INDEX_ROBOTS }
    : {};
}

export default async function HomePage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  return (
    <MemberShell locale={locale}>
      <HomeClient locale={locale} />
    </MemberShell>
  );
}
