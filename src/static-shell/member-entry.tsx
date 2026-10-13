import { getSettingsMessages } from "@/i18n/messages/settings";
import { Plus } from "lucide-react";
import { createRoot } from "react-dom/client";

import { HomeClient } from "@/app/[locale]/home/home-client";
import { LibraryClient } from "@/app/[locale]/library/library-client";
import { OnboardingClient } from "@/app/[locale]/onboarding/onboarding-client";
import { HistoryClient } from "@/app/[locale]/plays/history-client";
import { PlayForm } from "@/app/[locale]/plays/new/play-form";
import { ProfileClient } from "@/app/[locale]/profile/profile-client";
import { RecommendationsClient } from "@/app/[locale]/recommendations/recommendations-client";
import { ModerationClient } from "@/app/[locale]/moderation/moderation-client";
import { EditPlayClient } from "@/app/[locale]/plays/[playId]/edit/edit-play-client";
import { ReportForm } from "@/app/[locale]/report/report-form";
import {
  SettingsClient,
  type SettingsSection,
} from "@/app/[locale]/settings/settings-client";
import { AppHeader } from "@/components/app-header";
import { AccountDeletionPendingClient } from "@/components/account-deletion-pending-client";
import { GameDetailClient } from "@/components/game-detail-client";
import { MemberShell } from "@/components/member-shell";
import { OfflineStatus } from "@/components/offline-status";
import { PageHeader } from "@/components/page-header";
import { Providers } from "@/components/providers";
import { ProtectedSessionBoundary } from "@/components/protected-session-boundary";
import { PublicProfileClient } from "@/components/public-profile-client";
import { SiteHeader } from "@/components/site-header";
import { getMessages, isLocale, localizedPath, type Locale } from "@/i18n";

import { useClientPageMetadata } from "@/lib/client-page-metadata";

const rootElement = document.getElementById("member-static-root");
if (!rootElement) throw new Error("Member static root was not found.");

const localeValue = rootElement.dataset.locale;
const locale = isLocale(localeValue) ? localeValue : "en";
const configuredRoute = rootElement.dataset.route ?? "home";
const pathSegments = window.location.pathname.split("/").filter(Boolean);
const automaticRoute =
  pathSegments[0] === locale &&
  pathSegments[1] === "games" &&
  pathSegments.length === 3
    ? "game-detail"
    : pathSegments[0] === locale &&
        pathSegments[1] === "u" &&
        pathSegments.length === 3
      ? "public-profile"
      : pathSegments[0] === locale &&
          pathSegments[1] === "plays" &&
          pathSegments[3] === "edit" &&
          pathSegments.length === 4
        ? "play-edit"
        : "not-found";
const route = configuredRoute === "auto" ? automaticRoute : configuredRoute;
const messages = getMessages(locale);
const settingsMessages = getSettingsMessages(locale);
const deletionRecovery =
  route === "settings" &&
  new URLSearchParams(window.location.search).get("deletion") === "pending";

function shell(children: React.ReactNode, requireAuth = true) {
  return (
    <MemberShell locale={locale} requireAuth={requireAuth}>
      {children}
    </MemberShell>
  );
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
  useClientPageMetadata({
    path: window.location.pathname,
    title:
      route === "not-found"
        ? messages.common.states.empty
        : route === "play-edit"
          ? messages.play.editTitle
          : undefined,
    index: false,
  });
  if (route === "not-found") {
    return (
      <main
        id="main-content"
        className="mx-auto max-w-3xl px-4 py-16 text-center"
      >
        <h1 className="text-3xl font-black">{messages.common.states.empty}</h1>
        <a
          href={localizedPath(locale)}
          className="bg-brand mt-6 inline-flex min-h-11 items-center rounded-xl px-4 font-bold text-white"
        >
          {messages.navigation.home}
        </a>
      </main>
    );
  }
  if (route === "game-detail") {
    const rawId = window.location.pathname.split("/").filter(Boolean).at(-1);
    const bggId = rawId && /^\d+$/.test(rawId) ? Number(rawId) : 0;
    return shell(
      bggId > 0 ? (
        <GameDetailClient locale={locale} bggId={bggId} />
      ) : (
        <main id="main-content" className="mx-auto max-w-3xl px-4 py-16">
          <p className="text-muted font-bold">{messages.common.states.empty}</p>
        </main>
      ),
      false,
    );
  }
  if (route === "play-edit") {
    const segments = window.location.pathname.split("/").filter(Boolean);
    const playId = segments.at(-2) ?? "";
    return standardPage(
      messages.play.editTitle,
      <EditPlayClient locale={locale} playId={playId} />,
      { description: messages.play.emptyDescription },
    );
  }
  if (route === "moderation") {
    return standardPage(
      messages.moderation.queueTitle,
      <ModerationClient locale={locale} dataMode="supabase" />,
      { narrow: true, description: messages.moderation.auditLog },
    );
  }
  if (route === "public-profile") {
    const username =
      window.location.pathname.split("/").filter(Boolean).at(-1) ?? "";
    return (
      <>
        <SiteHeader locale={locale} />
        <main id="main-content">
          <PublicProfileClient locale={locale} username={username} />
        </main>
      </>
    );
  }
  if (route === "report") {
    const rawUsername =
      new URLSearchParams(window.location.search)
        .get("profile")
        ?.toLocaleLowerCase() ?? "anya-plays";
    const username = /^[a-z0-9][a-z0-9_-]{2,29}$/.test(rawUsername)
      ? rawUsername
      : "anya-plays";
    return (
      <>
        <SiteHeader locale={locale} />
        <main
          id="main-content"
          className="mx-auto max-w-2xl px-4 py-10 sm:px-6 sm:py-14"
        >
          <div className="border-line bg-surface shadow-card rounded-[2rem] border p-6 sm:p-8">
            <ReportForm locale={locale} username={username} />
          </div>
        </main>
      </>
    );
  }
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
    if (deletionRecovery) {
      return (
        <>
          <SiteHeader locale={locale} />
          <AccountDeletionPendingClient locale={locale} />
        </>
      );
    }
    return standardPage(
      settingsMessages.title,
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
        <AppHeader
          locale={locale}
          mode="member"
          showLogPlay={false}
          action={
            <a
              href={localizedPath(locale, "/home")}
              className="text-muted hover:bg-surface hover:text-ink hidden min-h-11 items-center rounded-xl px-3 text-sm font-bold sm:inline-flex"
            >
              {messages.onboarding.exit}
            </a>
          }
        />
        <ProtectedSessionBoundary locale={locale}>
          <main id="main-content">
            <OnboardingClient locale={locale} />
          </main>
        </ProtectedSessionBoundary>
      </>
    );
  }
  throw new Error(`Unsupported member static route: ${route}`);
}

createRoot(rootElement).render(
  <Providers
    dataMode="supabase"
    requireAuth={
      route !== "public-profile" &&
      route !== "report" &&
      route !== "game-detail" &&
      route !== "not-found" &&
      !deletionRecovery
    }
  >
    <MemberRoute locale={locale} />
    <OfflineStatus message={messages.common.states.offline} />
  </Providers>,
);
