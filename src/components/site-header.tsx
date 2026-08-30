import { AppHeader } from "@/components/app-header";
import type { Locale } from "@/i18n";

export function SiteHeader({
  locale,
  staticFallback = false,
}: {
  locale: Locale;
  staticFallback?: boolean;
}) {
  return (
    <div data-site-header-static-root data-locale={locale}>
      <AppHeader locale={locale} forcePublic={staticFallback} />
    </div>
  );
}
