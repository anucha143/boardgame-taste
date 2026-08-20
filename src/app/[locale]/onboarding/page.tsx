import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Brand } from "@/components/brand";
import { getMessages, isLocale, localizedPath } from "@/i18n";
import { requireProtectedPage } from "@/lib/supabase/protected-access.server";

import { OnboardingClient } from "./onboarding-client";

export const dynamic = "force-dynamic";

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
  await requireProtectedPage(locale, `/${locale}/onboarding`);
  const m = getMessages(locale);
  return (
    <>
      <header className="border-line bg-canvas border-b">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
          <div className="flex items-center gap-2">
            <Link
              href={localizedPath(locale, "/home")}
              className="text-muted hover:bg-surface hover:text-ink hidden min-h-11 items-center rounded-xl px-3 text-sm font-bold sm:inline-flex"
            >
              {m.onboarding.exit}
            </Link>
          </div>
        </div>
      </header>
      <main id="main-content">
        <OnboardingClient locale={locale} />
      </main>
    </>
  );
}
