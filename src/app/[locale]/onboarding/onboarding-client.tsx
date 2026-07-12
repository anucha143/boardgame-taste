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
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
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
  const errorRef = useRef<HTMLDivElement>(null);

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
      setError(
        locale === "th"
          ? "เลือกอย่างน้อย 3 เกม หรือข้ามขั้นตอนนี้เพื่อทำต่อ"
          : "Choose at least 3 games, or skip this step to continue.",
      );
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

  function finish() {
    store.updateProfile(draft);
    for (const gameId of selectedGames) {
      const existing = store.library.find((entry) => entry.gameId === gameId);
      if (!existing?.statuses.includes("favorite")) {
        store.toggleStatus(gameId, "favorite");
      }
    }
    window.localStorage.removeItem("meeplemate-onboarding-step");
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
          </div>
        )}

        {step === 1 && (
          <div className="mt-7 grid gap-7">
            <fieldset>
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
                      checked={draft.experience === value}
                      onChange={() => update("experience", value)}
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
                <span className="grid size-14 place-items-center rounded-full bg-accent-soft text-lg font-black text-accent">
                  {draft.displayName.slice(0, 2).toLocaleUpperCase()}
                </span>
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
                onClick={finish}
                className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
              >
                <Eye aria-hidden="true" className="size-4" />
                {m.onboarding.complete}
              </button>
            )}
          </div>
        </div>
      </section>
    </div>
  );
}
