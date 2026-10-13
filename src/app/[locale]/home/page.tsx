import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberShell } from "@/components/member-shell";
import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { getMessages, isLocale } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { HomeClient } from "./home-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? {
        title: getMessages(locale).navigation.home,
        robots: { index: false, follow: false },
      }
    : {};
}

export default async function HomePage({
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
        route="home"
        title={getMessages(locale).navigation.home}
      />
    );
  }
  await requireProtectedPage(locale, `/${locale}/home`);
  return (
    <MemberShell locale={locale}>
      <HomeClient locale={locale} />
    </MemberShell>
  );
}
