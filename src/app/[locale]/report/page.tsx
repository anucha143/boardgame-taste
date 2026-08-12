import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { Brand } from "@/components/brand";
import { isLocale } from "@/i18n";
import { NO_INDEX_ROBOTS } from "@/lib/seo";

import { ReportForm } from "./report-form";

export const metadata: Metadata = { robots: NO_INDEX_ROBOTS };

export default async function ReportPage({
  params,
  searchParams,
}: {
  params: Promise<{ locale: string }>;
  searchParams: Promise<{ profile?: string }>;
}) {
  const [{ locale }, query] = await Promise.all([params, searchParams]);
  if (!isLocale(locale)) notFound();
  const username = query.profile?.toLocaleLowerCase();
  if (!username) notFound();
  if (!/^[a-z0-9][a-z0-9_-]{2,29}$/.test(username)) notFound();
  return (
    <>
      <header className="border-line bg-canvas border-b">
        <div className="mx-auto flex min-h-17 max-w-4xl items-center justify-between px-4 sm:px-6">
          <Brand locale={locale} />
        </div>
      </header>
      <main
        id="main-content"
        className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14"
      >
        <div className="border-line bg-surface shadow-card rounded-[2rem] border p-6 sm:p-8">
          <ReportForm locale={locale} username={username} />
        </div>
      </main>
    </>
  );
}
