import { createRoot } from "react-dom/client";

import { MfaChallengeForm } from "@/app/[locale]/auth/mfa/mfa-challenge-form";
import { AuthLayout } from "@/components/auth-layout";
import { isLocale, localizedPath } from "@/i18n";

const rootElement = document.getElementById("auth-mfa-static-root");
if (!rootElement) throw new Error("Auth MFA static root was not found.");

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";
const rawNext = new URLSearchParams(window.location.search).get("next");
const next =
  rawNext?.startsWith(`/${locale}/`) && !rawNext.startsWith("//")
    ? rawNext
    : localizedPath(locale, "/home");

createRoot(rootElement).render(
  <AuthLayout locale={locale}>
    <MfaChallengeForm locale={locale} next={next} />
  </AuthLayout>,
);
