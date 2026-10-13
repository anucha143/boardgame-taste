"use client";

import { getSettingsMessages } from "@/i18n/messages/settings";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import {
  CheckCircle2,
  Download,
  Eye,
  LogOut,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useEffect, useRef, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { AvatarUploader } from "@/components/avatar-uploader";
import { BlockedProfiles } from "@/components/blocked-profiles";
import { MfaSettings } from "@/components/mfa-settings";
import { PlayStylePicker } from "@/components/play-style-picker";
import { TaxonomyPreferencePicker } from "@/components/taxonomy-preference-picker";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { signOutToLocalizedLanding } from "@/modules/auth/sign-out.client";
import { useDemoStore } from "@/modules/demo/store";
import type { DemoProfile } from "@/modules/demo/types";
import {
  legacyPlayStyleFor,
  normalizeProfilePlayStyles,
} from "@/modules/profiles/play-styles";

export type SettingsSection = "profile" | "preferences" | "privacy" | "account";
const DELETE_CONFIRMATION = "DELETE";

async function blobToBase64(blob: Blob) {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(reader.error ?? new Error("Read failed"));
    reader.onload = () => {
      const value = reader.result;
      if (typeof value !== "string") {
        reject(new Error("Unexpected file result"));
        return;
      }
      resolve(value.slice(value.indexOf(",") + 1));
    };
    reader.readAsDataURL(blob);
  });
}

function downloadJson(document: unknown) {
  const url = URL.createObjectURL(
    new Blob([JSON.stringify(document, null, 2)], {
      type: "application/json",
    }),
  );
  const link = window.document.createElement("a");
  link.href = url;
  link.download = "boardgametaste-data-export.json";
  link.click();
  URL.revokeObjectURL(url);
}

export function SettingsClient({
  locale,
  initialSection = "profile",
}: {
  locale: Locale;
  initialSection?: SettingsSection;
}) {
  const m = getMessages(locale);
  const settingsMessages = getSettingsMessages(locale);
  const router = useRouter();
  const store = useDemoStore();
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState("");
  const [savedProfile, setSavedProfile] = useState(store.profile);
  const saveAttempt = useRef(0);
  const [draft, setDraft] = useState<DemoProfile>(store.profile);
  const [section, setSection] = useState<SettingsSection>(initialSection);
  const [savedSection, setSavedSection] = useState<SettingsSection | null>(
    null,
  );
  const [accountError, setAccountError] = useState("");
  const [deleting, setDeleting] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [deletionAccountId, setDeletionAccountId] = useState<string | null>(
    null,
  );
  const [deleteConfirmation, setDeleteConfirmation] = useState("");
  const [draftReady, setDraftReady] = useState(false);
  const hydratedDraft = useRef(false);
  const [draftAccount, setDraftAccount] = useState(store.accountId);
  const hasUnsavedChanges =
    draftReady && JSON.stringify(draft) !== JSON.stringify(savedProfile);

  useEffect(() => {
    if (
      store.hydrated &&
      (!hydratedDraft.current || draftAccount !== store.accountId)
    ) {
      hydratedDraft.current = true;
      setDraftAccount(store.accountId);
      setSaving(false);
      setSaveError("");
      setSavedSection(null);
      setDraft(store.profile);
      setSavedProfile(store.profile);
      setDraftReady(true);
    }
  }, [store.hydrated, store.profile, store.accountId, draftAccount]);

  useEffect(() => {
    if (!hasUnsavedChanges && !saving) return;
    const unload = (event: BeforeUnloadEvent) => {
      event.preventDefault();
      event.returnValue = "";
    };
    const navigate = (event: MouseEvent) => {
      const link = (event.target as Element)?.closest?.("a[href]");
      if (
        !link ||
        event.defaultPrevented ||
        event.ctrlKey ||
        event.metaKey ||
        event.shiftKey ||
        event.altKey ||
        event.button !== 0 ||
        link.getAttribute("target") === "_blank" ||
        link.hasAttribute("download")
      )
        return;
      const url = new URL(link.getAttribute("href")!, window.location.href);
      if (
        url.pathname === window.location.pathname &&
        url.search === window.location.search
      )
        return;
      if (
        !window.confirm(
          "Your changes have not been saved yet. Leave this page?",
        )
      ) {
        event.preventDefault();
        event.stopPropagation();
      }
    };
    window.addEventListener("beforeunload", unload);
    document.addEventListener("click", navigate, true);
    return () => {
      window.removeEventListener("beforeunload", unload);
      document.removeEventListener("click", navigate, true);
    };
  }, [hasUnsavedChanges, saving]);
  useEffect(
    () => () => {
      saveAttempt.current += 1;
    },
    [store.accountId],
  );

  const sections: Array<{ key: SettingsSection; label: string }> = [
    { key: "profile", label: settingsMessages.profile },
    { key: "preferences", label: settingsMessages.preferences },
    { key: "privacy", label: settingsMessages.privacy },
    { key: "account", label: settingsMessages.account },
  ];

  function update<Key extends keyof DemoProfile>(
    key: Key,
    value: DemoProfile[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setSavedSection(null);
  }

  function updatePlayStyles(
    value: ReturnType<typeof normalizeProfilePlayStyles>,
  ) {
    setDraft((current) => ({
      ...current,
      playStyles: value,
      playStyle: legacyPlayStyleFor(value),
    }));
    setSavedSection(null);
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const attempt = ++saveAttempt.current;
    const submitted = draft;
    setSaving(true);
    setSaveError("");
    setSavedSection(null);
    try {
      // Send edited fields only, preserving independent avatar/account updates.
      const patch = Object.fromEntries(
        Object.entries(submitted).filter(
          ([key, value]) =>
            JSON.stringify(value) !==
            JSON.stringify(savedProfile[key as keyof DemoProfile]),
        ),
      ) as Partial<DemoProfile>;
      await store.saveProfile(patch);
      if (attempt !== saveAttempt.current) return;
      setSavedProfile(submitted);
      setSavedSection(section);
    } catch {
      if (attempt === saveAttempt.current)
        setSaveError(
          "Your changes have not been confirmed. Please try saving again. If another session changed this profile, reload before editing again.",
        );
    } finally {
      if (attempt === saveAttempt.current) setSaving(false);
    }
  }

  async function exportData() {
    if (store.dataMode === "supabase") {
      setAccountError("");
      try {
        const supabase = createClient();
        const [userResult, consent, profile] = await Promise.all([
          supabase.auth.getUser(),
          supabase
            .from("account_consents")
            .select(
              "terms_version,privacy_version,terms_accepted_at,privacy_acknowledged_at,created_at",
            )
            .single(),
          supabase.from("profiles").select("avatar_path,created_at").single(),
        ]);
        const user = userResult.data.user;
        if (
          userResult.error ||
          !user ||
          consent.error ||
          !consent.data ||
          profile.error ||
          !profile.data
        ) {
          throw new Error("Export metadata is unavailable");
        }

        let avatar: {
          fileName: string;
          contentType: string;
          base64: string;
        } | null = null;
        if (profile.data.avatar_path) {
          const avatarResponse = await edgeApiFetch("/api/me/avatar", {
            cache: "no-store",
          });
          const avatarPayload = (await avatarResponse
            .json()
            .catch(() => null)) as { avatarUrl?: string | null } | null;
          if (!avatarResponse.ok || !avatarPayload?.avatarUrl) {
            throw new Error("Avatar export is unavailable");
          }
          const download = await fetch(avatarPayload.avatarUrl, {
            cache: "no-store",
          });
          if (!download.ok) throw new Error("Avatar download failed");
          const blob = await download.blob();
          avatar = {
            fileName: "profile-image.webp",
            contentType: blob.type || "image/webp",
            base64: await blobToBase64(blob),
          };
        }

        downloadJson({
          exportedAt: new Date().toISOString(),
          account: {
            id: user.id,
            email: user.email ?? null,
            createdAt: user.created_at,
            profileCreatedAt: profile.data.created_at,
          },
          consent: {
            termsVersion: consent.data.terms_version,
            privacyVersion: consent.data.privacy_version,
            termsAcceptedAt: consent.data.terms_accepted_at,
            privacyAcknowledgedAt: consent.data.privacy_acknowledged_at,
            recordedAt: consent.data.created_at,
          },
          avatar,
          profile: store.profile,
          library: store.library,
          plays: store.plays,
          hiddenRecommendations: store.hiddenRecommendations,
        });
      } catch {
        setAccountError(m.common.states.error);
      }
      return;
    }
    downloadJson({
      exportedAt: new Date().toISOString(),
      profile: store.profile,
      library: store.library,
      plays: store.plays,
    });
  }

  async function deleteAccount() {
    if (store.dataMode === "fixture") {
      store.resetDemo();
      router.push(localizedPath(locale));
      return;
    }
    setDeleting(true);
    setAccountError("");
    try {
      const response = await edgeApiFetch("/api/me/account", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "permanent",
          confirmation: deleteConfirmation,
          accountId: deletionAccountId,
        }),
      });
      if (response.status === 202) {
        window.location.replace(
          `${localizedPath(locale, "/settings")}?section=account&deletion=pending`,
        );
        return;
      }
      const payload = (await response.json().catch(() => null)) as {
        status?: string;
      } | null;
      if (response.status !== 200 || payload?.status !== "deleted")
        throw new Error("delete failed");
      await signOutToLocalizedLanding({ locale, signOut: store.signOut });
    } catch {
      setAccountError(m.common.states.error);
      setDeleting(false);
    }
  }

  async function signOut() {
    await signOutToLocalizedLanding({ locale, signOut: store.signOut });
  }

  if (!draftReady || draftAccount !== store.accountId) {
    return (
      <div
        role="status"
        className="border-line bg-surface text-muted mt-8 rounded-2xl border p-6 font-semibold"
      >
        {m.common.states.loading}
      </div>
    );
  }

  return (
    <div className="mt-8 grid gap-7 lg:grid-cols-[14rem_1fr] lg:items-start">
      <nav
        aria-label={settingsMessages.title}
        className="border-line bg-surface grid grid-cols-2 gap-2 rounded-2xl border p-2 shadow-xs lg:sticky lg:top-24 lg:grid-cols-1"
      >
        {sections.map((item) => (
          <button
            key={item.key}
            type="button"
            onClick={() => {
              setSection(item.key);
              setSavedSection(null);
            }}
            aria-current={section === item.key ? "page" : undefined}
            className={cn(
              "focus-visible:outline-brand min-h-11 min-w-0 rounded-xl px-3 text-center text-sm leading-5 font-bold focus-visible:outline-3 lg:text-left",
              section === item.key
                ? "bg-brand-soft text-brand-ink"
                : "text-muted hover:bg-surface-strong hover:text-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <form onSubmit={(event) => void save(event)} className="min-w-0">
        {savedSection === section && !hasUnsavedChanges && !saving && (
          <div
            role="status"
            className="border-brand/20 bg-brand-soft text-brand-ink mb-4 flex items-center gap-2 rounded-2xl border px-4 py-3 text-sm font-bold"
          >
            <CheckCircle2 aria-hidden="true" className="size-4" />
            {settingsMessages.saved}
          </div>
        )}

        {(hasUnsavedChanges || saving) && (
          <p
            role="status"
            className="bg-accent-soft mb-4 rounded-xl p-3 text-sm font-bold"
          >
            {saving ? "Saving your changes..." : "You have unsaved changes"}
          </p>
        )}
        {saveError && (
          <p
            role="alert"
            className="bg-danger-soft text-danger mb-4 rounded-xl p-3 text-sm"
          >
            {saveError}
          </p>
        )}
        {section === "profile" && (
          <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
            <h2 className="text-2xl font-black tracking-[-0.035em]">
              {settingsMessages.profile}
            </h2>
            <div className="mt-6">
              <AvatarUploader locale={locale} displayName={draft.displayName} />
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.displayNameLabel}
                <input
                  value={draft.displayName}
                  onChange={(event) =>
                    update("displayName", event.target.value)
                  }
                  required
                  maxLength={80}
                  className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 rounded-xl border px-3 outline-none focus:ring-3"
                />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.usernameLabel}
                <span className="relative">
                  <span className="text-muted pointer-events-none absolute top-1/2 left-3 -translate-y-1/2">
                    @
                  </span>
                  <input
                    value={draft.username}
                    onChange={(event) =>
                      update(
                        "username",
                        event.target.value
                          .toLocaleLowerCase()
                          .replace(/[^a-z0-9_-]/g, ""),
                      )
                    }
                    required
                    pattern="[a-z0-9_\\-]{3,30}"
                    maxLength={30}
                    className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 w-full rounded-xl border pr-3 pl-8 outline-none focus:ring-3"
                  />
                </span>
                <span className="text-muted leading-5 font-normal">
                  {m.onboarding.usernameHint}
                </span>
              </label>
            </div>
            <label className="mt-5 grid gap-2 text-sm font-bold">
              {m.onboarding.bioLabel}
              <textarea
                value={draft.bio}
                onChange={(event) => update("bio", event.target.value)}
                maxLength={300}
                rows={4}
                className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 resize-y rounded-xl border p-3 outline-none focus:ring-3"
              />
              <span className="text-muted text-right font-normal tabular-nums">
                {draft.bio.length}/300
              </span>
            </label>
          </section>
        )}

        {section === "preferences" && (
          <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
            <h2 className="text-2xl font-black tracking-[-0.035em]">
              {settingsMessages.preferences}
            </h2>
            <p className="text-muted mt-2 leading-7">
              {m.onboarding.preferencesDescription}
            </p>
            <fieldset className="mt-6">
              <legend className="font-black">
                {m.onboarding.experienceLabel}
              </legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-4">
                {(
                  [
                    ["unspecified", m.onboarding.experienceUnspecified],
                    ["beginner", m.onboarding.experienceBeginner],
                    ["intermediate", m.onboarding.experienceIntermediate],
                    ["experienced", m.onboarding.experienceExperienced],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 font-bold",
                      draft.experience === value
                        ? "border-brand bg-brand-soft text-brand-ink"
                        : "border-line bg-canvas",
                    )}
                  >
                    <input
                      type="radio"
                      name="experience"
                      value={value}
                      checked={draft.experience === value}
                      onChange={() => update("experience", value)}
                      className="accent-brand size-4"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6">
              <PlayStylePicker
                locale={locale}
                value={normalizeProfilePlayStyles(draft)}
                onChange={updatePlayStyles}
              />
            </div>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <fieldset>
                <legend className="font-black">
                  {m.onboarding.playerCountLabel}
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="text-muted grid gap-1.5 text-sm font-bold">
                    Min
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={draft.preferredPlayers[0]}
                      onChange={(event) =>
                        update("preferredPlayers", [
                          Number(event.target.value),
                          draft.preferredPlayers[1],
                        ])
                      }
                      className="border-strong bg-canvas text-ink focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                    />
                  </label>
                  <label className="text-muted grid gap-1.5 text-sm font-bold">
                    Max
                    <input
                      type="number"
                      min="1"
                      max="20"
                      value={draft.preferredPlayers[1]}
                      onChange={(event) =>
                        update("preferredPlayers", [
                          draft.preferredPlayers[0],
                          Number(event.target.value),
                        ])
                      }
                      className="border-strong bg-canvas text-ink focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                    />
                  </label>
                </div>
              </fieldset>
              <fieldset>
                <legend className="font-black">
                  {m.onboarding.durationLabel}
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="text-muted grid gap-1.5 text-sm font-bold">
                    Min
                    <input
                      type="number"
                      min="5"
                      max="600"
                      value={draft.preferredDuration[0]}
                      onChange={(event) =>
                        update("preferredDuration", [
                          Number(event.target.value),
                          draft.preferredDuration[1],
                        ])
                      }
                      className="border-strong bg-canvas text-ink focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                    />
                  </label>
                  <label className="text-muted grid gap-1.5 text-sm font-bold">
                    Max
                    <input
                      type="number"
                      min="5"
                      max="600"
                      value={draft.preferredDuration[1]}
                      onChange={(event) =>
                        update("preferredDuration", [
                          draft.preferredDuration[0],
                          Number(event.target.value),
                        ])
                      }
                      className="border-strong bg-canvas text-ink focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                    />
                  </label>
                </div>
              </fieldset>
            </div>
            <fieldset className="mt-6">
              <legend className="font-black">
                {m.onboarding.complexityLabel}
              </legend>
              <div className="mt-3 grid grid-cols-2 gap-3 sm:max-w-md">
                <label className="text-muted grid gap-1.5 text-sm font-bold">
                  Min
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={draft.preferredComplexity[0]}
                    onChange={(event) =>
                      update("preferredComplexity", [
                        Number(event.target.value),
                        draft.preferredComplexity[1],
                      ])
                    }
                    className="border-strong bg-canvas text-ink focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                  />
                </label>
                <label className="text-muted grid gap-1.5 text-sm font-bold">
                  Max
                  <input
                    type="number"
                    min="0"
                    max="5"
                    step="0.1"
                    value={draft.preferredComplexity[1]}
                    onChange={(event) =>
                      update("preferredComplexity", [
                        draft.preferredComplexity[0],
                        Number(event.target.value),
                      ])
                    }
                    className="border-strong bg-canvas text-ink focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                  />
                </label>
              </div>
            </fieldset>
            <div className="border-line mt-7 border-t pt-7">
              <TaxonomyPreferencePicker
                locale={locale}
                mechanics={draft.favoriteMechanics}
                categories={draft.favoriteCategories}
                onMechanicsChange={(values) =>
                  update("favoriteMechanics", values)
                }
                onCategoriesChange={(values) =>
                  update("favoriteCategories", values)
                }
              />
            </div>
          </section>
        )}

        {section === "privacy" && (
          <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
            <div className="flex items-start gap-3">
              <span className="bg-brand-soft text-brand grid size-11 shrink-0 place-items-center rounded-2xl">
                <ShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="text-2xl font-black tracking-[-0.035em]">
                  {settingsMessages.privacy}
                </h2>
                <p className="text-muted mt-1 leading-7">
                  {m.landing.privacyDescription}
                </p>
              </div>
            </div>
            <fieldset className="mt-7">
              <legend className="font-black">
                {settingsMessages.profileVisibility}
              </legend>
              <div className="mt-3 grid gap-3">
                {(
                  [
                    [
                      "private",
                      m.common.visibility.private,
                      m.common.visibility.privateDescription,
                    ],
                    [
                      "unlisted",
                      m.common.visibility.unlisted,
                      m.common.visibility.unlistedDescription,
                    ],
                    [
                      "public",
                      m.common.visibility.public,
                      m.common.visibility.publicDescription,
                    ],
                  ] as const
                ).map(([value, label, description]) => (
                  <label
                    key={value}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-2xl border p-4",
                      draft.visibility === value
                        ? "border-brand bg-brand-soft"
                        : "border-line bg-canvas",
                    )}
                  >
                    <input
                      type="radio"
                      name="visibility"
                      value={value}
                      checked={draft.visibility === value}
                      onChange={() => update("visibility", value)}
                      className="accent-brand mt-1 size-4"
                    />
                    <span>
                      <strong className="text-ink block">{label}</strong>
                      <span className="text-muted mt-1 block text-sm leading-6">
                        {description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="border-line mt-7 grid gap-3 border-t pt-6">
              <label className="bg-canvas flex cursor-pointer items-start gap-3 rounded-2xl p-4">
                <input
                  type="checkbox"
                  checked={draft.showRecentPlays}
                  onChange={(event) =>
                    update("showRecentPlays", event.target.checked)
                  }
                  className="accent-brand mt-1 size-4"
                />
                <span>
                  <strong className="block">
                    {settingsMessages.recentPlayVisibility}
                  </strong>
                  <span className="text-muted mt-1 block text-sm leading-6">
                    {m.legal.publicDataWarning}
                  </span>
                </span>
              </label>
              <label className="bg-canvas flex cursor-pointer items-start gap-3 rounded-2xl p-4">
                <input
                  type="checkbox"
                  checked={draft.showPlayStyles ?? false}
                  onChange={(event) =>
                    update("showPlayStyles", event.target.checked)
                  }
                  className="accent-brand mt-1 size-4"
                />
                <span>
                  <strong className="block">
                    {settingsMessages.playStylesVisibility}
                  </strong>
                  <span className="text-muted mt-1 block text-sm leading-6">
                    {m.legal.publicDataWarning}
                  </span>
                </span>
              </label>
              <label className="bg-canvas flex cursor-pointer items-start gap-3 rounded-2xl p-4">
                <input
                  type="checkbox"
                  checked={draft.showInterests}
                  onChange={(event) =>
                    update("showInterests", event.target.checked)
                  }
                  className="accent-brand mt-1 size-4"
                />
                <span>
                  <strong className="block">
                    {settingsMessages.interestsVisibility}
                  </strong>
                  <span className="text-muted mt-1 block text-sm leading-6">
                    {m.legal.publicDataWarning}
                  </span>
                </span>
              </label>
              <label className="bg-canvas flex cursor-pointer items-start gap-3 rounded-2xl p-4">
                <input
                  type="checkbox"
                  checked={draft.showLibrary}
                  onChange={(event) =>
                    update("showLibrary", event.target.checked)
                  }
                  className="accent-brand mt-1 size-4"
                />
                <span>
                  <strong className="block">
                    {settingsMessages.libraryVisibility}
                  </strong>
                  <span className="text-muted mt-1 block text-sm leading-6">
                    {m.legal.publicDataWarning}
                  </span>
                </span>
              </label>
            </div>
            <Link
              href={localizedPath(locale, "/profile")}
              className="text-brand hover:bg-brand-soft focus-visible:outline-brand mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-bold focus-visible:outline-3"
            >
              <Eye aria-hidden="true" className="size-4" />
              {settingsMessages.privacyPreview}
            </Link>
          </section>
        )}

        {section === "account" && (
          <div className="grid gap-5">
            {store.dataMode === "supabase" && (
              <>
                <MfaSettings locale={locale} />
                <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
                  <h2 className="text-2xl font-black tracking-[-0.035em]">
                    {m.navigation.signOut}
                  </h2>
                  <button
                    type="button"
                    onClick={() => void signOut()}
                    className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
                  >
                    <LogOut aria-hidden="true" className="size-4" />
                    {m.navigation.signOut}
                  </button>
                </section>
                <BlockedProfiles locale={locale} />
              </>
            )}
            <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
              <h2 className="text-2xl font-black tracking-[-0.035em]">
                {settingsMessages.exportTitle}
              </h2>
              <p className="text-muted mt-2 leading-7">
                {settingsMessages.exportDescription}
              </p>
              <button
                type="button"
                onClick={() => void exportData()}
                className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
              >
                <Download aria-hidden="true" className="size-4" />
                {settingsMessages.exportAction}
              </button>
            </section>

            {store.dataMode === "fixture" && (
              <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
                <h2 className="text-xl font-black">Demo data</h2>
                <p className="text-muted mt-2 text-sm leading-6">
                  Restore the sample library, plays, recommendations, and
                  profile on this device.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    store.resetDemo();
                    setDraft(store.profile);
                  }}
                  className="border-line hover:bg-surface-strong focus-visible:outline-brand mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  Reset demo
                </button>
              </section>
            )}

            <section className="border-danger/30 bg-danger-soft rounded-3xl border p-5 sm:p-7">
              <h2 className="text-danger text-2xl font-black tracking-[-0.035em]">
                {settingsMessages.deleteAccountTitle}
              </h2>
              <p className="text-muted mt-2 leading-7">
                {settingsMessages.deleteAccountDescription}
              </p>
              {accountError && (
                <p
                  role="alert"
                  className="bg-surface text-danger mt-3 rounded-xl px-3 py-2 text-sm font-semibold"
                >
                  {accountError}
                </p>
              )}
              <AlertDialog.Root
                open={deleteDialogOpen}
                onOpenChange={(open) => {
                  setDeleteDialogOpen(open);
                  setDeleteConfirmation("");
                  setDeletionAccountId(open ? store.accountId : null);
                }}
              >
                <AlertDialog.Trigger className="bg-danger focus-visible:outline-danger mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-white hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-2">
                  <Trash2 aria-hidden="true" className="size-4" />
                  {settingsMessages.deleteAccountAction}
                </AlertDialog.Trigger>
                <AlertDialog.Portal>
                  <AlertDialog.Backdrop className="bg-ink/45 fixed inset-0 z-50 backdrop-blur-[2px]" />
                  <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
                    <AlertDialog.Popup className="bg-surface shadow-card w-full max-w-md rounded-3xl p-6 outline-none">
                      <AlertDialog.Title className="text-2xl font-black">
                        {settingsMessages.deleteAccountTitle}
                      </AlertDialog.Title>
                      <AlertDialog.Description className="text-muted mt-2 leading-7">
                        {settingsMessages.deleteAccountDescription}
                      </AlertDialog.Description>
                      <label className="mt-5 grid gap-2 text-sm font-bold">
                        {settingsMessages.deleteAccountConfirm.replace(
                          "{confirmation}",
                          DELETE_CONFIRMATION,
                        )}
                        <input
                          autoComplete="off"
                          autoCapitalize="characters"
                          spellCheck={false}
                          value={deleteConfirmation}
                          onChange={(event) =>
                            setDeleteConfirmation(event.target.value)
                          }
                          disabled={deleting}
                          className="border-strong bg-canvas focus:border-danger focus:ring-danger/18 min-h-12 rounded-xl border px-3 font-mono outline-none focus:ring-3 disabled:opacity-60"
                        />
                      </label>
                      {accountError && (
                        <p
                          role="alert"
                          className="bg-danger-soft text-danger mt-3 rounded-xl px-3 py-2 text-sm font-semibold"
                        >
                          {accountError}
                        </p>
                      )}
                      <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <AlertDialog.Close
                          disabled={deleting}
                          className="border-line hover:bg-surface-strong focus-visible:outline-brand min-h-11 rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:opacity-60"
                        >
                          {m.common.actions.cancel}
                        </AlertDialog.Close>
                        <button
                          type="button"
                          disabled={
                            deleting ||
                            deleteConfirmation !== DELETE_CONFIRMATION
                          }
                          onClick={() => void deleteAccount()}
                          className="bg-danger focus-visible:outline-danger min-h-11 rounded-xl px-4 font-bold text-white focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-60"
                        >
                          {deleting
                            ? m.common.states.saving
                            : settingsMessages.deleteAccountAction}
                        </button>
                      </div>
                    </AlertDialog.Popup>
                  </AlertDialog.Viewport>
                </AlertDialog.Portal>
              </AlertDialog.Root>
            </section>
          </div>
        )}

        {section !== "account" && hasUnsavedChanges && (
          <div className="border-line bg-surface/95 shadow-card sticky bottom-[calc(5.2rem+env(safe-area-inset-bottom))] mt-4 flex justify-end rounded-2xl border p-3 backdrop-blur-sm lg:bottom-4">
            <button
              type="submit"
              disabled={saving}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              <Save aria-hidden="true" className="size-4" />
              {m.common.actions.save}
            </button>
          </div>
        )}
      </form>
    </div>
  );
}
