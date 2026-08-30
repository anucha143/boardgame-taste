import { createRoot } from "react-dom/client";

import { AuthCallbackClient } from "@/components/auth-callback-client";
import { Providers } from "@/components/providers";
import { isLocale } from "@/i18n";

const rootElement = document.getElementById("auth-callback-static-root");
if (!rootElement) throw new Error("Auth callback static root was not found.");

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";

createRoot(rootElement).render(
  <Providers dataMode="supabase">
    <AuthCallbackClient locale={locale} />
  </Providers>,
);
