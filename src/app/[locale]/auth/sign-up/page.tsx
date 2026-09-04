import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthLayout } from "@/components/auth-layout";
import { getMessages, isLocale } from "@/i18n";
import { env } from "@/lib/env";

import { EmailAuthForm } from "../sign-in/sign-in-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).navigation.signUp, robots: { index: false } }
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
  if (process.env.STATIC_SHELL_BUILD === "1") {
    return (
      <div id="auth-static-root" data-locale={locale} data-intent="sign-up">
        <AuthLayout locale={locale} staticFallback>
          <p className="text-muted" role="status">
            {getMessages(locale).common.states.loading}
          </p>
        </AuthLayout>
      </div>
    );
  }
  const query = await searchParams;
  const requestedNext = query.next;
  const next =
    requestedNext?.startsWith(`/${locale}/`) && !requestedNext.startsWith("//")
      ? requestedNext
      : undefined;
  return (
    <AuthLayout locale={locale}>
      <EmailAuthForm
        locale={locale}
        dataMode={env.APP_DATA_MODE}
        intent="sign-up"
        next={next}
        initialError={
          query.error === "invalid_or_expired"
            ? query.provider
              ? getMessages(locale).auth.oauthError
              : getMessages(locale).auth.linkExpired
            : query.error === "consent_required"
              ? getMessages(locale).auth.consentRequired
              : query.error === "oauth_failed"
                ? getMessages(locale).auth.oauthError
                : undefined
        }
      />
    </AuthLayout>
  );
}
