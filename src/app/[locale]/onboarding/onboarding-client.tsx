"use client";

import {
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCircle2,
  Eye,
  ShieldCheck,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { Avatar } from "@/components/avatar";
import { AvatarUploader } from "@/components/avatar-uploader";
import { TaxonomyPreferencePicker } from "@/components/taxonomy-preference-picker";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { trackProductEvent } from "@/lib/product-events.client";
import { COMMON_TIME_ZONES } from "@/lib/time-zones";
import { DEMO_GAMES } from "@/modules/demo/data";
import { useDemoStore } from "@/modules/demo/store";
import type { DemoProfile } from "@/modules/demo/types";

const TOTAL_STEPS = 4;
const RESERVED_NAMES = new Set(["admin", "support", "moderator", "meeplemate"]);

export function OnboardingClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const router = useRouter();
  const store = useDemoStore();
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<DemoProfile>({
    ...store.profile,
    visibility: "private",
  });
  const [selectedGames, setSelectedGames] = useState<number[]>(
    store.library
      .filter((entry) => entry.statuses.includes("favorite"))
      .map((entry) => entry.gameId),
  );
  const [error, setError] = useState<string | null>(null);
  const [resumed, setResumed] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const errorRef = useRef<HTMLDivElement>(null);
  const hydratedDraft = useRef(false);

  useEffect(() => {
    if (store.hydrated && !hydratedDraft.current) {
      hydratedDraft.current = true;
      setDraft({ ...store.profile, visibility: "private" });
      setSelectedGames(
        store.library
          .filter((entry) => entry.statuses.includes("favorite"))
          .map((entry) => entry.gameId),
      );
      setDraftReady(true);
    }
  }, [store.hydrated, store.library, store.profile]);

  useEffect(() => {
    const stored = window.localStorage.getItem("meeplemate-onboarding-step");
    if (!stored) return;
    const parsed = Number(stored);
    if (Number.isInteger(parsed) && parsed > 0 && parsed < TOTAL_STEPS) {
      const timer = window.setTimeout(() => {
        setStep(parsed);
        setResumed(true);
      }, 0);
      return () => window.clearTimeout(timer);
    }
  }, []);

  useEffect(() => {
    window.localStorage.setItem("meeplemate-onboarding-step", String(step));
  }, [step]);

  const usernameState = useMemo(() => {
    if (!/^[a-z0-9_-]{3,30}$/.test(draft.username)) return "invalid";
    if (RESERVED_NAMES.has(draft.username)) return "taken";
    return "available";
  }, [draft.username]);

  function update<Key extends keyof DemoProfile>(
    key: Key,
    value: DemoProfile[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function next() {
    if (step === 0) {
      if (!draft.displayName.trim()) {
        setError(m.common.validation.required);
      } else if (usernameState !== "available") {
        setError(
          usernameState === "taken"
            ? m.onboarding.usernameTaken
            : m.onboarding.usernameHint,
        );
      } else {
        store.updateProfile(draft);
        setStep(1);
        return;
      }
      window.setTimeout(() => errorRef.current?.focus(), 0);
      return;
    }

    if (step === 2 && selectedGames.length < 3) {
      setError("Choose at least 3 games, or skip this step to continue.");
      window.setTimeout(() => errorRef.current?.focus(), 0);
      return;
    }

    store.updateProfile(draft);
    setError(null);
    setStep((current) => Math.min(TOTAL_STEPS - 1, current + 1));
  }

  function toggleGame(gameId: number) {
    setSelectedGames((current) =>
      current.includes(gameId)
        ? current.filter((id) => id !== gameId)
        : [...current, gameId],
    );
    setError(null);
  }

  async function finish() {
    setFinishing(true);
    setError(null);
    const completed = await store.completeOnboarding(draft, selectedGames);
    if (!completed) {
      setFinishing(false);
      setError(m.common.states.error);
      window.setTimeout(() => errorRef.current?.focus(), 0);
      return;
    }
    window.localStorage.removeItem("meeplemate-onboarding-step");
    if (store.dataMode === "supabase" && store.authenticated) {
      trackProductEvent("onboarding_completed", {
        starterGames: selectedGames.length,
      });
    }
    router.push(localizedPath(locale, "/home"));
  }

  const titles = [
    m.onboarding.identityTitle,
    m.onboarding.playStyleTitle,
    m.onboarding.starterGamesTitle,
    m.onboarding.privacyPreviewTitle,
  ];
  const descriptions = [
    m.onboarding.identityDescription,
    m.onboarding.preferencesDescription,
    m.onboarding.starterGamesDescription,
    m.onboarding.privacyPreviewDescription,
  ];

  if (!draftReady) {
    return (
      <main
        id="main-content"
        className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12"
      >
        <div
          role="status"
          aria-busy="true"
          className="rounded-[2rem] border border-line bg-surface p-6 shadow-card sm:p-8"
        >
          <p className="font-bold text-muted">{m.common.states.loading}</p>
          <div className="mt-5 grid animate-pulse gap-4 motion-reduce:animate-none">
            <span className="h-10 w-2/3 rounded-xl bg-surface-strong" />
            <span className="h-12 rounded-xl bg-surface-strong" />
            <span className="h-12 rounded-xl bg-surface-strong" />
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-sm font-black text-brand">
            {m.onboarding.progress
              .replace("{current}", String(step + 1))
              .replace("{total}", String(TOTAL_STEPS))}
          </p>
          <p className="mt-1 flex items-center gap-1.5 text-xs font-semibold text-muted">
            <CheckCircle2 aria-hidden="true" className="size-3.5 text-brand" />
            {m.onboarding.autoSaved}
          </p>
        </div>
        <div className="flex gap-1.5" aria-hidden="true">
          {Array.from({ length: TOTAL_STEPS }, (_, index) => (
            <span
              key={index}
              className={cn(
                "h-2 w-8 rounded-full",
                index <= step ? "bg-brand" : "bg-surface-strong",
              )}
            />
          ))}
        </div>
      </div>

      {resumed && (
        <div role="status" className="mt-5 rounded-2xl bg-brand-soft px-4 py-3 text-sm font-semibold text-brand-ink">
          {m.onboarding.resumeNotice}
        </div>
      )}

      <section className="mt-6 rounded-[2rem] border border-line bg-surface p-5 shadow-card sm:p-8">
        <h1 className="text-balance text-3xl font-black tracking-[-0.045em] sm:text-4xl">
          {titles[step]}
        </h1>
        <p className="mt-2 max-w-2xl text-pretty leading-7 text-muted">
          {descriptions[step]}
        </p>

        {error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="mt-5 rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-semibold text-danger outline-none focus:ring-3 focus:ring-danger/20"
          >
            {error}
          </div>
        )}

        {step === 0 && (
          <div className="mt-7 grid gap-5">
            <AvatarUploader
              locale={locale}
              displayName={draft.displayName}
              onAvatarUrlChange={setAvatarUrl}
            />
            <label className="grid gap-2 text-sm font-bold">
              {m.onboarding.displayNameLabel} <span className="text-danger">*</span>
              <input
                autoFocus
                value={draft.displayName}
                onChange={(event) => update("displayName", event.target.value)}
                maxLength={80}
                className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
              />
            </label>
            <label className="grid gap-2 text-sm font-bold">
              {m.onboarding.usernameLabel} <span className="text-danger">*</span>
              <span className="relative">
                <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-muted">@</span>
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
                  maxLength={30}
                  aria-describedby="username-state"
                  className="min-h-12 w-full rounded-xl border border-strong bg-canvas pl-8 pr-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
                />
              </span>
              <span
                id="username-state"
                className={cn(
                  "font-normal",
                  usernameState === "available" ? "text-brand" : "text-muted",
                )}
              >
                {usernameState === "available"
                  ? m.onboarding.usernameAvailable
                  : usernameState === "taken"
                    ? m.onboarding.usernameTaken
                    : m.onboarding.usernameHint}
              </span>
            </label>
            <label className="grid gap-2 text-sm font-bold">
              {m.onboarding.bioLabel} <span className="font-normal text-muted">({m.common.labels.optional})</span>
              <textarea
                value={draft.bio}
                onChange={(event) => update("bio", event.target.value)}
                rows={4}
                maxLength={300}
                className="resize-y rounded-xl border border-strong bg-canvas p-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
              />
            </label>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.areaLabel}
                <input
                  value={draft.area}
                  onChange={(event) => update("area", event.target.value)}
                  maxLength={80}
                  className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand"
                />
                <span className="font-normal leading-5 text-muted">
                  {m.onboarding.areaHint}
                </span>
              </label>
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.timeZoneLabel}
                <input
                  list="onboarding-time-zones"
                  value={draft.timeZone}
                  onChange={(event) => update("timeZone", event.target.value)}
                  required
                  className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand"
                />
                <datalist id="onboarding-time-zones">
                  {COMMON_TIME_ZONES.map((zone) => (
                    <option key={zone} value={zone} />
                  ))}
                </datalist>
                <span className="font-normal leading-5 text-muted">
                  {m.onboarding.timeZoneHint}
                </span>
              </label>
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="mt-7 grid gap-7">
            <fieldset>
              <legend className="font-black">{m.onboarding.experienceLabel}</legend>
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
                      checked={draft.experience === value}
                      onChange={() => update("experience", value)}
                      className="size-4 accent-brand"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <fieldset>
              <legend className="font-black">{m.onboarding.playStyleLabel}</legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
                {(
                  [
                    ["unspecified", m.onboarding.playStyleUnspecified],
                    ["casual", m.onboarding.playStyleCasual],
                    ["competitive", m.onboarding.playStyleCompetitive],
                    ["cooperative", m.onboarding.playStyleCooperative],
                    ["mixed", m.onboarding.playStyleMixed],
                  ] as const
                ).map(([value, label]) => (
                  <label
                    key={value}
                    className={cn(
                      "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 font-bold",
                      draft.playStyle === value
                        ? "border-brand bg-brand-soft text-brand-ink"
                        : "border-line bg-canvas",
                    )}
                  >
                    <input
                      type="radio"
                      name="play-style"
                      checked={draft.playStyle === value}
                      onChange={() => update("playStyle", value)}
                      className="size-4 accent-brand"
                    />
                    {label}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-5 sm:grid-cols-2">
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.playerCountLabel}
                <select
                  value={`${draft.preferredPlayers[0]}-${draft.preferredPlayers[1]}`}
                  onChange={(event) => {
                    const [min, max] = event.target.value.split("-").map(Number);
                    update("preferredPlayers", [min!, max!]);
                  }}
                  className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand"
                >
                  <option value="1-2">1–2</option>
                  <option value="2-4">2–4</option>
                  <option value="3-6">3–6</option>
                  <option value="5-8">5–8</option>
                </select>
              </label>
              <label className="grid gap-2 text-sm font-bold">
                {m.onboarding.durationLabel}
                <select
                  value={`${draft.preferredDuration[0]}-${draft.preferredDuration[1]}`}
                  onChange={(event) => {
                    const [min, max] = event.target.value.split("-").map(Number);
                    update("preferredDuration", [min!, max!]);
                  }}
                  className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand"
                >
                  <option value="15-30">15–30 min</option>
                  <option value="30-60">30–60 min</option>
                  <option value="60-120">60–120 min</option>
                  <option value="120-240">120+ min</option>
                </select>
              </label>
            </div>
            <fieldset>
              <legend className="font-black">
                {m.onboarding.complexityLabel}
              </legend>
              <div className="mt-3 grid gap-2 sm:grid-cols-3">
                {(
                  [
                    [[1, 2], m.onboarding.complexityLight],
                    [[1.5, 3], m.onboarding.complexityMedium],
                    [[2.5, 5], m.onboarding.complexityHeavy],
                  ] as const
                ).map(([range, label]) => {
                  const checked =
                    draft.preferredComplexity[0] === range[0] &&
                    draft.preferredComplexity[1] === range[1];
                  return (
                    <label
                      key={label}
                      className={cn(
                        "flex min-h-12 cursor-pointer items-center gap-3 rounded-xl border px-3 font-bold",
                        checked
                          ? "border-brand bg-brand-soft text-brand-ink"
                          : "border-line bg-canvas",
                      )}
                    >
                      <input
                        type="radio"
                        name="preferred-complexity"
                        checked={checked}
                        onChange={() =>
                          update("preferredComplexity", [range[0], range[1]])
                        }
                        className="size-4 accent-brand"
                      />
                      {label}
                    </label>
                  );
                })}
              </div>
            </fieldset>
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
        )}

        {step === 2 && (
          <div className="mt-7">
            <p className="text-sm font-bold text-muted" aria-live="polite">
              {m.onboarding.selectedGames.replace(
                "{count}",
                String(selectedGames.length),
              )}
            </p>
            <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {DEMO_GAMES.map((game) => {
                const selected = selectedGames.includes(game.bggId);
                return (
                  <button
                    key={game.bggId}
                    type="button"
                    aria-pressed={selected}
                    onClick={() => toggleGame(game.bggId)}
                    className={cn(
                      "relative rounded-2xl border p-2 text-left transition-transform hover:-translate-y-0.5 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand motion-reduce:transform-none",
                      selected
                        ? "border-brand bg-brand-soft"
                        : "border-line bg-canvas",
                    )}
                  >
                    <GameCover game={game} />
                    <span className="mt-2 block truncate px-1 font-black">
                      {game.title}
                    </span>
                    {selected && (
                      <span className="absolute right-3 top-3 grid size-8 place-items-center rounded-full bg-brand text-white shadow-md">
                        <Check aria-hidden="true" className="size-4" />
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_17rem]">
            <div className="rounded-3xl border border-line bg-canvas p-5">
              <div className="flex items-center gap-3">
                <Avatar
                  displayName={draft.displayName}
                  url={avatarUrl}
                  className="size-14 text-lg"
                />
                <div>
                  <h2 className="text-xl font-black">{draft.displayName}</h2>
                  <p className="text-sm font-semibold text-muted">@{draft.username}</p>
                </div>
              </div>
              <p className="mt-4 text-pretty leading-7 text-muted">{draft.bio}</p>
              <div className="mt-4 flex flex-wrap gap-2">
                {selectedGames.slice(0, 4).map((id) => {
                  const game = DEMO_GAMES.find((item) => item.bggId === id);
                  return game ? (
                    <span key={id} className="rounded-full bg-brand-soft px-3 py-1.5 text-xs font-bold text-brand-ink">
                      {game.title}
                    </span>
                  ) : null;
                })}
              </div>
            </div>
            <div className="grid content-start gap-3">
              <label className="flex cursor-pointer items-start gap-3 rounded-2xl border border-line bg-surface p-4">
                <input
                  type="checkbox"
                  checked={draft.openToInvites}
                  onChange={(event) => update("openToInvites", event.target.checked)}
                  className="mt-1 size-4 accent-brand"
                />
                <span className="font-bold">{m.onboarding.openToInvites}</span>
              </label>
              <label className="grid gap-2 text-sm font-bold">
                {m.settings.profileVisibility}
                <select
                  value={draft.visibility}
                  onChange={(event) =>
                    update(
                      "visibility",
                      event.target.value as DemoProfile["visibility"],
                    )
                  }
                  className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand"
                >
                  <option value="private">{m.common.visibility.private}</option>
                  <option value="unlisted">{m.common.visibility.unlisted}</option>
                  <option value="public">{m.common.visibility.public}</option>
                </select>
              </label>
              <div className="flex items-start gap-2 rounded-2xl bg-brand-soft p-3 text-sm leading-6 text-brand-ink">
                <ShieldCheck aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
                {m.landing.privacyDescription}
              </div>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-col-reverse gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setStep((current) => Math.max(0, current - 1))}
            disabled={step === 0}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-3 focus-visible:outline-brand disabled:invisible"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {m.common.actions.back}
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            {(step === 1 || step === 2) && (
              <button
                type="button"
                onClick={() => {
                  setError(null);
                  setStep((current) => current + 1);
                }}
                className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 font-bold text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
              >
                {m.common.actions.skip}
              </button>
            )}
            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={next}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                {m.common.actions.continue}
                <ArrowRight aria-hidden="true" className="size-4" />
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void finish()}
                disabled={finishing}
                aria-busy={finishing}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-60"
              >
                <Eye aria-hidden="true" className="size-4" />
                {finishing ? m.common.states.saving : m.onboarding.complete}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
