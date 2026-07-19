import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Brand } from "@/components/brand";
import { getMessages, isLocale } from "@/i18n";
import { env } from "@/lib/env";

import { SignInForm } from "./sign-in-form";

export async function generateMetadata({ params }: { params: Promise<{ locale: string }> }): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale) ? { title: getMessages(locale).navigation.signIn, robots: { index: false } } : {};
}

export default async function SignInPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const requestedNext = (await searchParams).next;
  const next =
    requestedNext?.startsWith(`/${locale}/`) && !requestedNext.startsWith("//")
      ? requestedNext
      : undefined;
  return (
    <div className="min-h-dvh">
      <header className="border-b border-line">
        <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Brand locale={locale} />
        </div>
      </header>
      <main id="main-content" className="grid min-h-[calc(100dvh-4.25rem)] place-items-center px-4 py-10">
        <div className="w-full max-w-md rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-8">
          <SignInForm locale={locale} dataMode={env.APP_DATA_MODE} next={next} />
        </div>
      </main>
    </div>
  );
}
