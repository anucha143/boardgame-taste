import { publicPageMetadata } from "@/lib/seo";
import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";

import { DiscoverClient } from "./discover-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const copy = getMessages(locale).search;
  return publicPageMetadata({
    locale,
    path: "/discover",
    title: copy.title,
    description: copy.description,
  });
}

export default async function DiscoverPage({
  params,
}: {
  params: Promise<{ locale: string }>;
}) {
  const { locale } = await params;
  if (!isLocale(locale)) notFound();
  const m = getMessages(locale);
  if (process.env.STATIC_SHELL_BUILD === "1") {
    return (
      <div id="discover-static-root" data-locale={locale}>
        <main
          id="main-content"
          className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
        >
          <PageHeader
            title={m.search.title}
            description={m.search.description}
          />
          <p className="text-muted mt-8" role="status">
            {m.common.states.loading}
          </p>
          <noscript>
            <p className="text-muted mt-3">
              JavaScript is required to browse the catalog.
            </p>
          </noscript>
        </main>
      </div>
    );
  }
  return (
    <MemberShell locale={locale} requireAuth={false}>
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader title={m.search.title} description={m.search.description} />
        <Suspense
          fallback={<div className="mt-8 min-h-96" aria-hidden="true" />}
        >
          <DiscoverClient locale={locale} />
        </Suspense>
      </main>
    </MemberShell>
  );
}
