"use client";

import { useEffect, type ReactNode } from "react";

import { localizedPath, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function ProtectedSessionBoundary({
  children,
  enabled = true,
  locale,
  onSessionMissing,
}: {
  children: ReactNode;
  enabled?: boolean;
  locale: Locale;
  onSessionMissing?: (href: string) => void;
}) {
  const { authenticated, dataMode, hydrated, signingOut } = useDemoStore();
  const sessionMissing =
    enabled && dataMode === "supabase" && hydrated && !authenticated;

  useEffect(() => {
    if (!sessionMissing || signingOut) return;
    const next = `${window.location.pathname}${window.location.search}`;
    const destination = new URL(
      localizedPath(locale, "/auth/sign-in"),
      window.location.origin,
    );
    destination.searchParams.set("next", next);
    if (onSessionMissing)
      onSessionMissing(destination.pathname + destination.search);
    else window.location.assign(destination);
  }, [locale, onSessionMissing, sessionMissing, signingOut]);

  return sessionMissing ? null : children;
}
