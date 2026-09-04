import { createRoot } from "react-dom/client";

import { EmailAuthForm } from "@/app/[locale]/auth/sign-in/sign-in-form";
import { AuthLayout } from "@/components/auth-layout";
import { OfflineStatus } from "@/components/offline-status";
import { Providers } from "@/components/providers";
import { getMessages, isLocale } from "@/i18n";
import { safeAuthNext, type AuthIntent } from "@/modules/auth/redirects";

const rootElement = document.getElementById("auth-static-root");
if (!rootElement) {
  throw new Error("Auth static root was not found.");
}

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";
const intent: AuthIntent =
  rootElement.dataset.intent === "sign-up" ? "sign-up" : "sign-in";
const query = new URLSearchParams(window.location.search);
const next = safeAuthNext(locale, query.get("next"));
const messages = getMessages(locale);
const initialError =
  query.get("error") === "invalid_or_expired"
    ? query.get("provider")
      ? messages.auth.oauthError
      : messages.auth.linkExpired
    : query.get("error") === "consent_required"
      ? messages.auth.consentRequired
      : query.get("error") === "oauth_failed"
        ? messages.auth.oauthError
        : undefined;

createRoot(rootElement).render(
  <Providers dataMode="supabase">
    <AuthLayout locale={locale}>
      <EmailAuthForm
        locale={locale}
        dataMode="supabase"
        intent={intent}
        next={next}
        initialError={initialError}
      />
    </AuthLayout>
    <OfflineStatus message={messages.common.states.offline} />
  </Providers>,
);
