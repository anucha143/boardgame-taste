"use client";

import { localizedPath, type Locale } from "@/i18n";

export async function signOutToLocalizedLanding({
  locale,
  navigate = (href) => window.location.replace(href),
  signOut,
}: {
  locale: Locale;
  navigate?: (href: string) => void;
  signOut: () => Promise<void>;
}) {
  try {
    await signOut();
  } catch {
    // Local account state is already cleared. Never leave it on a protected URL.
  }
  navigate(localizedPath(locale));
}
