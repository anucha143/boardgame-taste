import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { MemberShell } from "@/components/member-shell";
import { PageHeader } from "@/components/page-header";
import { getMessages, isLocale } from "@/i18n";
import { buildPublicMetadata } from "@/lib/seo";
import { getCatalogFeatureFlags } from "@/modules/catalog/rollout.server";

import { DiscoverClient } from "./discover-client";
import { LegacyDiscoverClient } from "./legacy-discover-client";

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  if (!isLocale(locale)) return {};
  const messages = getMessages(locale);
  return buildPublicMetadata({
    title: messages.search.title,
    description: messages.search.description,
    path: `/${locale}/discover`,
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
  const catalogFlags = getCatalogFeatureFlags();
  return (
    <MemberShell locale={locale}>
      <main
        id="main-content"
        className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
      >
        <PageHeader title={m.search.title} description={m.search.description} />
        <Suspense
          fallback={<div className="mt-8 min-h-96" aria-hidden="true" />}
        >
          {catalogFlags.catalog_v2_search ? (
            <DiscoverClient
              locale={locale}
              layoutSwitcherEnabled={catalogFlags.catalog_layout_switcher}
            />
          ) : (
            <LegacyDiscoverClient locale={locale} />
          )}
        </Suspense>
      </main>
    </MemberShell>
  );
}
