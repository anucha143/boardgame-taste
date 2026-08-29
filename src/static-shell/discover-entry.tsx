import { createRoot } from "react-dom/client";

import { OfflineStatus } from "@/components/offline-status";
import { PageHeader } from "@/components/page-header";
import { Providers } from "@/components/providers";
import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale } from "@/i18n";
import { DiscoverClient } from "@/app/[locale]/discover/discover-client";

const rootElement = document.getElementById("discover-static-root");
if (!rootElement) {
  throw new Error("Discover static root was not found.");
}

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";
const messages = getMessages(locale);

createRoot(rootElement).render(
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
  </Providers>,
);
