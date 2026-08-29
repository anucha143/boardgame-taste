import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { AuthLayout } from "@/components/auth-layout";
import { getMessages, isLocale } from "@/i18n";

export const metadata: Metadata = { robots: { index: false } };

export default async function MfaStaticShell({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();

  return (
    <div id="auth-mfa-static-root" data-locale={locale}>
      <AuthLayout locale={locale} staticFallback>
        <p className="text-muted" role="status">
          {getMessages(locale).common.states.loading}
        </p>
      </AuthLayout>
    </div>
  );
}
