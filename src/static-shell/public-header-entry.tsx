import { createRoot } from "react-dom/client";

import { AppHeader } from "@/components/app-header";
import { Providers } from "@/components/providers";
import { isLocale } from "@/i18n";

const rootElement = document.querySelector<HTMLElement>(
  "[data-site-header-static-root]",
);
if (!rootElement) throw new Error("Public header static root was not found.");

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";

createRoot(rootElement).render(
  <Providers dataMode="supabase">
    <AppHeader locale={locale} />
  </Providers>,
);
