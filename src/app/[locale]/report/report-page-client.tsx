"use client";

import { useSearchParams } from "next/navigation";

import type { Locale } from "@/i18n";

import { ReportForm } from "./report-form";

export function ReportPageClient({ locale }: { locale: Locale }) {
  const rawUsername =
    useSearchParams().get("profile")?.toLocaleLowerCase() ?? "anya-plays";
  const username = /^[a-z0-9][a-z0-9_-]{2,29}$/.test(rawUsername)
    ? rawUsername
    : "anya-plays";
  return <ReportForm locale={locale} username={username} />;
}
