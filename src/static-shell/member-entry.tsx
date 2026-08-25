import { Plus } from "lucide-react";
import { createRoot } from "react-dom/client";

import { HomeClient } from "@/app/[locale]/home/home-client";
import { LibraryClient } from "@/app/[locale]/library/library-client";
import { OnboardingClient } from "@/app/[locale]/onboarding/onboarding-client";
import { HistoryClient } from "@/app/[locale]/plays/history-client";
import { PlayForm } from "@/app/[locale]/plays/new/play-form";
import { ProfileClient } from "@/app/[locale]/profile/profile-client";
import { RecommendationsClient } from "@/app/[locale]/recommendations/recommendations-client";
import {
  SettingsClient,
  type SettingsSection,
} from "@/app/[locale]/settings/settings-client";
import { Brand } from "@/components/brand";
import { MemberShell } from "@/components/member-shell";
import { OfflineStatus } from "@/components/offline-status";
import { PageHeader } from "@/components/page-header";
import { Providers } from "@/components/providers";
import { getMessages, isLocale, localizedPath, type Locale } from "@/i18n";

const rootElement = document.getElementById("member-static-root");
if (!rootElement) throw new Error("Member static root was not found.");

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";
const route = rootElement.dataset.route ?? "home";
const messages = getMessages(locale);

function shell(children: React.ReactNode) {
  return <MemberShell locale={locale}>{children}</MemberShell>;
}

function standardPage(
  title: string,
  child: React.ReactNode,
  options: {
    description?: string;
    narrow?: boolean;
    action?: React.ReactNode;
  } = {},
) {
  return shell(
    <main
      id="main-content"
      className={`${options.narrow ? "max-w-5xl" : "max-w-7xl"} mx-auto px-4 py-9 sm:px-6 sm:py-12 lg:px-8`}
    >
      <PageHeader
        title={title}
        description={options.description}
        action={options.action}
      />
      {child}
    </main>,
  );
}

function requestedSettingsSection(): SettingsSection {
  const section = new URLSearchParams(window.location.search).get("section");
  return section === "preferences" ||
    section === "privacy" ||
    section === "account"
    ? section
    : "profile";
}

function MemberRoute({ locale }: { locale: Locale }) {
  if (route === "home") return shell(<HomeClient locale={locale} />);
  if (route === "library") {
    return standardPage(
      messages.library.title,
      <LibraryClient locale={locale} />,
      { description: messages.library.description },
    );
  }
  if (route === "plays") {
    return standardPage(
      messages.play.historyTitle,
      <HistoryClient locale={locale} />,
      {
        narrow: true,
        description: messages.play.historyDescription,
        action: (
          <a
            href={localizedPath(locale, "/plays/new")}
            className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            <Plus aria-hidden="true" className="size-4" />
            {messages.play.newTitle}
          </a>
        ),
      },
    );
  }
  if (route === "plays-new") {
    const rawGame = new URLSearchParams(window.location.search).get("game");
    const initialGameId =
      rawGame && /^\d+$/.test(rawGame) ? Number(rawGame) : undefined;
    return standardPage(
      messages.play.newTitle,
      <PlayForm locale={locale} initialGameId={initialGameId} />,
      { description: messages.play.emptyDescription },
    );
  }
  if (route === "recommendations") {
    return standardPage(
      messages.recommendations.title,
      <RecommendationsClient locale={locale} />,
      { narrow: true, description: messages.recommendations.description },
    );
  }
  if (route === "profile") {
    return shell(
      <main id="main-content">
        <ProfileClient locale={locale} />
      </main>,
    );
  }
  if (route === "settings") {
    return standardPage(
      messages.settings.title,
      <SettingsClient
        locale={locale}
        initialSection={requestedSettingsSection()}
      />,
      { narrow: true },
    );
  }
  if (route === "onboarding") {
    return (
      <>
        <header className="border-line bg-canvas border-b">
          <div className="mx-auto flex min-h-17 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6 lg:px-8">
            <Brand locale={locale} />
            <a
              href={localizedPath(locale, "/home")}
              className="text-muted hover:bg-surface hover:text-ink hidden min-h-11 items-center rounded-xl px-3 text-sm font-bold sm:inline-flex"
            >
              {messages.onboarding.exit}
            </a>
          </div>
        </header>
        <main id="main-content">
          <OnboardingClient locale={locale} />
        </main>
      </>
    );
  }
  throw new Error(`Unsupported member static route: ${route}`);
}

createRoot(rootElement).render(
  <Providers dataMode="supabase" requireAuth>
    <MemberRoute locale={locale} />
    <OfflineStatus message={messages.common.states.offline} />
  </Providers>,
);
