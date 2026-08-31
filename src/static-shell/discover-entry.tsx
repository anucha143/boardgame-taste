import { createPortal } from "react-dom";
import { createRoot } from "react-dom/client";

import { AppHeader } from "@/components/app-header";
import { LandingActions } from "@/components/landing-actions";
import { LandingPreviewCarousel } from "@/components/landing-preview-carousel";
import { OfflineStatus } from "@/components/offline-status";
import { PageHeader } from "@/components/page-header";
import { Providers } from "@/components/providers";
import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale } from "@/i18n";
import { DiscoverClient } from "@/app/[locale]/discover/discover-client";

const discoverRoot = document.getElementById("discover-static-root");
const landingRoot = document.getElementById("landing-static-client-root");
const publicHeaderRoot = document.querySelector<HTMLElement>(
  "[data-site-header-static-root]",
);
const landingActionsRoot = document.getElementById(
  "landing-actions-static-root",
);
const landingPreviewRoot = document.getElementById(
  "landing-preview-static-root",
);
const rootElement = discoverRoot ?? landingRoot ?? publicHeaderRoot;
if (!rootElement) throw new Error("Public static client root was not found.");

if (landingRoot) {
  if (!publicHeaderRoot || !landingActionsRoot || !landingPreviewRoot) {
    throw new Error("Landing static client roots were not found.");
  }
  publicHeaderRoot.replaceChildren();
  landingActionsRoot.replaceChildren();
  landingPreviewRoot.replaceChildren();
}

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";
const messages = getMessages(locale);

createRoot(rootElement).render(
  discoverRoot ? (
    <Providers dataMode="supabase">
      <MemberShell locale={locale} requireAuth={false}>
        <main
          id="main-content"
          className="mx-auto max-w-7xl px-4 py-9 sm:px-6 sm:py-12 lg:px-8"
        >
          <PageHeader
            title={messages.search.title}
            description={messages.search.description}
          />
          <DiscoverClient locale={locale} />
        </main>
      </MemberShell>
      <OfflineStatus message={messages.common.states.offline} />
    </Providers>
  ) : landingRoot &&
    publicHeaderRoot &&
    landingActionsRoot &&
    landingPreviewRoot ? (
    <Providers dataMode="supabase">
      {createPortal(<AppHeader locale={locale} />, publicHeaderRoot)}
      {createPortal(<LandingActions locale={locale} />, landingActionsRoot)}
      {createPortal(<LandingPreviewCarousel />, landingPreviewRoot)}
    </Providers>
  ) : (
    <Providers dataMode="supabase">
      <AppHeader locale={locale} />
    </Providers>
  ),
);
