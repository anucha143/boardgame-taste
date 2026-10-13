import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MemberStaticPlaceholder } from "@/components/member-static-placeholder";
import { SiteHeader } from "@/components/site-header";
import { isLocale } from "@/i18n";

import { ReportPageClient } from "./report-page-client";

export const metadata: Metadata = { robots: { index: false, follow: false } };

export default async function ReportPage({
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
        route="report"
        title="Report profile"
      />
    );
  }
  return (
    <>
      <SiteHeader locale={locale} />
      <main
        id="main-content"
        className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="border-line bg-surface shadow-card rounded-[2rem] border p-6 sm:p-8">
          <ReportPageClient locale={locale} />
        </div>
      </main>
    </>
  );
}
