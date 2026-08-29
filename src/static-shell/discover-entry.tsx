import { createRoot } from "react-dom/client";

import { AppHeader } from "@/components/app-header";
import { OfflineStatus } from "@/components/offline-status";
import { PageHeader } from "@/components/page-header";
import { Providers } from "@/components/providers";
import { MemberShell } from "@/components/member-shell";
import { getMessages, isLocale } from "@/i18n";
import { DiscoverClient } from "@/app/[locale]/discover/discover-client";

const discoverRoot = document.getElementById("discover-static-root");
const publicHeaderRoot = discoverRoot
  ? null
  : document.querySelector<HTMLElement>("[data-site-header-static-root]");
const rootElement = discoverRoot ?? publicHeaderRoot;
if (!rootElement) throw new Error("Public static client root was not found.");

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
  ) : (
    <Providers dataMode="supabase">
      <AppHeader locale={locale} />
    </Providers>
  ),
);
