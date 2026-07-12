"use client";

import { Languages } from "lucide-react";
import type { Route } from "next";
import { usePathname, useRouter } from "next/navigation";

import {
  LOCALE_COOKIE_NAME,
  SUPPORTED_LOCALES,
  type Locale,
} from "@/i18n";

export function LanguageSwitcher({
  locale,
  label,
}: {
  locale: Locale;
  label?: string;
}) {
  const pathname = usePathname();
  const router = useRouter();

  function changeLocale(nextLocale: Locale) {
    document.cookie = `${LOCALE_COOKIE_NAME}=${nextLocale}; Path=/; Max-Age=31536000; SameSite=Lax`;
    const segments = pathname.split("/");
    segments[1] = nextLocale;
    const nextPath = (segments.join("/") || `/${nextLocale}`) as Route;
    router.push(nextPath);
  }

  return (
    <label className="relative inline-flex min-h-11 items-center gap-2 rounded-xl border border-line bg-surface px-3 text-sm font-semibold text-muted shadow-xs transition-colors hover:border-strong hover:text-ink focus-within:outline-3 focus-within:outline-offset-2 focus-within:outline-brand">
      <Languages aria-hidden="true" className="size-4" strokeWidth={2} />
      <span className="sr-only">{label ?? "Language"}</span>
      <select
        value={locale}
        onChange={(event) => changeLocale(event.target.value as Locale)}
        className="cursor-pointer appearance-none bg-transparent pr-4 outline-none"
        aria-label={label ?? "Language"}
      >
        {SUPPORTED_LOCALES.map((item) => (
          <option key={item} value={item}>
            {item === "th" ? "ไทย" : "EN"}
          </option>
        ))}
      </select>
      <span aria-hidden="true" className="pointer-events-none absolute right-2.5">
        ▾
      </span>
    </label>
  );
}
