import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthLayout } from "@/components/auth-layout";
import { getMessages, isLocale } from "@/i18n";
import { env } from "@/lib/env";
import { NO_INDEX_ROBOTS } from "@/lib/seo";

import { EmailAuthForm } from "../sign-in/sign-in-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).navigation.signUp, robots: NO_INDEX_ROBOTS }
    : {};
}

export default async function SignUpPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ next?: string; error?: string; provider?: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const query = await searchParams;
  const requestedNext = query.next;
  const next =
    requestedNext?.startsWith(`/${locale}/`) && !requestedNext.startsWith("//")
      ? requestedNext
      : undefined;
  return (
    <AuthLayout locale={locale} intent="sign-up">
      <EmailAuthForm
        locale={locale}
        dataMode={env.APP_DATA_MODE}
        intent="sign-up"
        next={next}
        initialError={
          query.error === "invalid_or_expired"
            ? getMessages(locale).auth.linkExpired
            : query.error === "consent_required"
              ? "Please create your profile here and accept the Terms of Community and Privacy Notice before continuing with Google."
              : query.error === "oauth_failed"
                ? `${query.provider === "google" ? "Google" : "Social"} sign-up could not be completed. Please try again.`
                : undefined
        }
      />
    </AuthLayout>
  );
}
