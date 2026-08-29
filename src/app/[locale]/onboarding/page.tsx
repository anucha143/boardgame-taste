import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { AppHeader } from "@/components/app-header";
import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { ProtectedSessionBoundary } from "@/components/protected-session-boundary";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { OnboardingClient } from "./onboarding-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).onboarding.title, robots: { index: false } }
    : {};
}

export default async function OnboardingPage({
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
        route="onboarding"
        title={m.onboarding.title}
      />
    );
  }
  await requireProtectedPage(locale, `/${locale}/onboarding`);
  return (
    <>
      <AppHeader
        locale={locale}
        mode="member"
        showLogPlay={false}
        action={
          <Link
            href={localizedPath(locale, "/home")}
            className="text-muted hover:bg-surface hover:text-ink hidden min-h-11 items-center rounded-xl px-3 text-sm font-bold sm:inline-flex"
          >
            {m.onboarding.exit}
          </Link>
        }
      />
      <ProtectedSessionBoundary locale={locale}>
        <main id="main-content">
          <OnboardingClient locale={locale} />
        </main>
      </ProtectedSessionBoundary>
    </>
  );
}
