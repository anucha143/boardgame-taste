"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import {
  CheckCircle2,
  Download,
  Eye,
  RotateCcw,
  Save,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { FormEvent, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";
import type { DemoProfile } from "@/modules/demo/types";

type Section = "profile" | "preferences" | "privacy" | "account";

export function SettingsClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const router = useRouter();
  const store = useDemoStore();
  const [draft, setDraft] = useState<DemoProfile>(store.profile);
  const [section, setSection] = useState<Section>("profile");
  const [savedSection, setSavedSection] = useState<Section | null>(null);

  const sections: Array<{ key: Section; label: string }> = [
    { key: "profile", label: m.settings.profile },
    { key: "preferences", label: m.settings.preferences },
    { key: "privacy", label: m.settings.privacy },
    { key: "account", label: m.settings.account },
  ];

  function update<Key extends keyof DemoProfile>(
    key: Key,
    value: DemoProfile[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setSavedSection(null);
  }

  function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    store.updateProfile(draft);
    setSavedSection(section);
  }

  function exportData() {
    const data = JSON.stringify(
      {
        exportedAt: new Date().toISOString(),
        profile: store.profile,
        library: store.library,
        plays: store.plays,
      },
      null,
      2,
    );
    const url = URL.createObjectURL(
      new Blob([data], { type: "application/json" }),
    );
    const link = document.createElement("a");
    link.href = url;
    link.download = "meeplemate-data-export.json";
    link.click();
    URL.revokeObjectURL(url);
  }

  function deleteDemoAccount() {
    store.resetDemo();
    router.push(localizedPath(locale));
  }

  return (
    <div className="mt-8 grid gap-7 lg:grid-cols-[14rem_1fr] lg:items-start">
      <nav
        aria-label={m.settings.title}
        className="flex gap-2 overflow-x-auto rounded-2xl border border-line bg-surface p-2 shadow-xs lg:sticky lg:top-24 lg:grid lg:overflow-visible"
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
              "min-h-11 shrink-0 rounded-xl px-3 text-left text-sm font-bold focus-visible:outline-3 focus-visible:outline-brand",
              section === item.key
                ? "bg-brand-soft text-brand-ink"
                : "text-muted hover:bg-surface-strong hover:text-ink",
            )}
          >
            {item.label}
          </button>
        ))}
      </nav>

      <form onSubmit={save} className="min-w-0">
        {savedSection === section && (
          <div
            role="status"
            className="mb-4 flex items-center gap-2 rounded-2xl border border-brand/20 bg-brand-soft px-4 py-3 text-sm font-bold text-brand-ink"
          >
            <CheckCircle2 aria-hidden="true" className="size-4" />
            {m.settings.saved}
          </div>
        )}

        {section === "profile" && (
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-7">
            <h2 className="text-2xl font-black tracking-[-0.035em]">
              {m.settings.profile}
            </h2>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.displayNameLabel}
                <input
                  value={draft.displayName}
                  onChange={(event) => update("displayName", event.target.value)}
                  required
                  maxLength={80}
                  className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
                />
              </label>
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.usernameLabel}
                <span className="relative">
                  <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">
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
                    pattern="[a-z0-9_-]{3,30}"
                    maxLength={30}
                    className="min-h-12 w-full rounded-xl border border-strong bg-canvas pl-8 pr-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
                  />
                </span>
                <span className="font-normal leading-5 text-muted">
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
                className="resize-y rounded-xl border border-strong bg-canvas p-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
              />
              <span className="text-right font-normal tabular-nums text-muted">
                {draft.bio.length}/300
              </span>
            </label>
            <label className="mt-5 grid gap-2 text-sm font-bold">
              {m.onboarding.areaLabel}
              <input
                value={draft.area}
                onChange={(event) => update("area", event.target.value)}
                maxLength={80}
                className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
              />
              <span className="font-normal leading-5 text-muted">
                {m.onboarding.areaHint}
              </span>
            </label>
          </section>
        )}

        {section === "preferences" && (
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-7">
            <h2 className="text-2xl font-black tracking-[-0.035em]">
              {m.settings.preferences}
            </h2>
            <p className="mt-2 leading-7 text-muted">
              {m.onboarding.preferencesDescription}
            </p>
            <fieldset className="mt-6">
              <legend className="font-black">{m.onboarding.experienceLabel}</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {(
                  [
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
                      className="size-4 accent-brand"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-6 grid gap-5 sm:grid-cols-2">
              <fieldset>
                <legend className="font-black">
                  {m.onboarding.playerCountLabel}
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="grid gap-1.5 text-sm font-bold text-muted">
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
                      className="min-h-12 rounded-xl border border-strong bg-canvas px-3 text-ink outline-none focus:border-brand"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-bold text-muted">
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
                      className="min-h-12 rounded-xl border border-strong bg-canvas px-3 text-ink outline-none focus:border-brand"
                    />
                  </label>
                </div>
              </fieldset>
              <fieldset>
                <legend className="font-black">
                  {m.onboarding.durationLabel}
                </legend>
                <div className="mt-3 grid grid-cols-2 gap-3">
                  <label className="grid gap-1.5 text-sm font-bold text-muted">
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
                      className="min-h-12 rounded-xl border border-strong bg-canvas px-3 text-ink outline-none focus:border-brand"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-bold text-muted">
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
                      className="min-h-12 rounded-xl border border-strong bg-canvas px-3 text-ink outline-none focus:border-brand"
                    />
                  </label>
                </div>
              </fieldset>
            </div>
          </section>
        )}

        {section === "privacy" && (
          <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-7">
            <div className="flex items-start gap-3">
              <span className="grid size-11 shrink-0 place-items-center rounded-2xl bg-brand-soft text-brand">
                <ShieldCheck aria-hidden="true" className="size-5" />
              </span>
              <div>
                <h2 className="text-2xl font-black tracking-[-0.035em]">
                  {m.settings.privacy}
                </h2>
                <p className="mt-1 leading-7 text-muted">
                  {m.landing.privacyDescription}
                </p>
              </div>
            </div>
            <fieldset className="mt-7">
              <legend className="font-black">{m.settings.profileVisibility}</legend>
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
                      className="mt-1 size-4 accent-brand"
                    />
                    <span>
                      <strong className="block text-ink">{label}</strong>
                      <span className="mt-1 block text-sm leading-6 text-muted">
                        {description}
                      </span>
                    </span>
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="mt-7 grid gap-3 border-t border-line pt-6">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-4">
                <input
                  type="checkbox"
                  checked={draft.showArea}
                  onChange={(event) => update("showArea", event.target.checked)}
                  className="mt-1 size-4 accent-brand"
                />
                <span>
                  <strong className="block">{m.settings.areaVisibility}</strong>
                  <span className="mt-1 block text-sm leading-6 text-muted">
                    {m.onboarding.areaHint}
                  </span>
                </span>
              </label>
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl bg-canvas p-4">
                <input
                  type="checkbox"
                  checked={draft.showRecentPlays}
                  onChange={(event) =>
                    update("showRecentPlays", event.target.checked)
                  }
                  className="mt-1 size-4 accent-brand"
                />
                <span>
                  <strong className="block">{m.settings.recentPlayVisibility}</strong>
                  <span className="mt-1 block text-sm leading-6 text-muted">
                    {m.legal.publicDataWarning}
                  </span>
                </span>
              </label>
            </div>
            <Link
              href={localizedPath(locale, "/profile")}
              className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-3 font-bold text-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand"
            >
              <Eye aria-hidden="true" className="size-4" />
              {m.settings.privacyPreview}
            </Link>
          </section>
        )}

        {section === "account" && (
          <div className="grid gap-5">
            <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-7">
              <h2 className="text-2xl font-black tracking-[-0.035em]">
                {m.settings.exportTitle}
              </h2>
              <p className="mt-2 leading-7 text-muted">
                {m.settings.exportDescription}
              </p>
              <button
                type="button"
                onClick={exportData}
                className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-bold hover:border-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand"
              >
                <Download aria-hidden="true" className="size-4" />
                {m.settings.exportAction}
              </button>
            </section>

            <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-7">
              <h2 className="text-xl font-black">Demo data</h2>
              <p className="mt-2 text-sm leading-6 text-muted">
                Restore the sample library, plays, recommendations, and profile on this device.
              </p>
              <button
                type="button"
                onClick={() => {
                  store.resetDemo();
                  setDraft(store.profile);
                }}
                className="mt-4 inline-flex min-h-11 items-center gap-2 rounded-xl border border-line px-4 font-bold hover:bg-surface-strong focus-visible:outline-3 focus-visible:outline-brand"
              >
                <RotateCcw aria-hidden="true" className="size-4" />
                Reset demo
              </button>
            </section>

            <section className="rounded-3xl border border-danger/30 bg-danger-soft p-5 sm:p-7">
              <h2 className="text-2xl font-black tracking-[-0.035em] text-danger">
                {m.settings.deleteAccountTitle}
              </h2>
              <p className="mt-2 leading-7 text-muted">
                {m.settings.deleteAccountDescription}
              </p>
              <AlertDialog.Root>
                <AlertDialog.Trigger className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl bg-danger px-4 font-bold text-white hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-danger">
                  <Trash2 aria-hidden="true" className="size-4" />
                  {m.settings.deleteAccountAction}
                </AlertDialog.Trigger>
                <AlertDialog.Portal>
                  <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px]" />
                  <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
                    <AlertDialog.Popup className="w-full max-w-md rounded-3xl bg-surface p-6 shadow-card outline-none">
                      <AlertDialog.Title className="text-2xl font-black">
                        {m.settings.deleteAccountTitle}
                      </AlertDialog.Title>
                      <AlertDialog.Description className="mt-2 leading-7 text-muted">
                        {m.settings.deleteAccountDescription}
                      </AlertDialog.Description>
                      <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                        <AlertDialog.Close autoFocus className="min-h-11 rounded-xl border border-line px-4 font-bold hover:bg-surface-strong focus-visible:outline-3 focus-visible:outline-brand">
                          {m.common.actions.cancel}
                        </AlertDialog.Close>
                        <AlertDialog.Close onClick={deleteDemoAccount} className="min-h-11 rounded-xl bg-danger px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-danger">
                          {m.settings.deleteAccountAction}
                        </AlertDialog.Close>
                      </div>
                    </AlertDialog.Popup>
                  </AlertDialog.Viewport>
                </AlertDialog.Portal>
              </AlertDialog.Root>
            </section>
          </div>
        )}

        {section !== "account" && (
          <div className="sticky bottom-[calc(5.2rem+env(safe-area-inset-bottom))] mt-4 flex justify-end rounded-2xl border border-line bg-surface/95 p-3 shadow-card backdrop-blur-sm lg:bottom-4">
            <button
              type="submit"
              className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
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
