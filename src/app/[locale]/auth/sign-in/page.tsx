import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthLayout } from "@/components/auth-layout";
import { getMessages, isLocale } from "@/i18n";
import { env } from "@/lib/env";
import { NO_INDEX_ROBOTS } from "@/lib/seo";

import { EmailAuthForm } from "./sign-in-form";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  return isLocale(locale)
    ? { title: getMessages(locale).navigation.signIn, robots: NO_INDEX_ROBOTS }
    : {};
}

export default async function SignInPage({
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
    <AuthLayout locale={locale} intent="sign-in">
      <EmailAuthForm
        locale={locale}
        dataMode={env.APP_DATA_MODE}
        intent="sign-in"
        next={next}
        initialError={
          query.error === "consent_required"
            ? "This Google account does not have a BoardgameTaste profile yet. Choose Create profile and accept the Terms of Community and Privacy Notice first."
            : query.error === "oauth_failed"
              ? `${query.provider === "facebook" ? "Facebook" : "Social"} sign-in was not completed. Please try again or use Google or email.`
              : query.error === "invalid_or_expired"
                ? getMessages(locale).auth.linkExpired
                : undefined
        }
      />
    </AuthLayout>
  );
}
