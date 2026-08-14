"use client";

import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  CheckCircle2,
  Eye,
  LibraryBig,
  ShieldCheck,
  Sparkles,
} from "lucide-react";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";

import { Avatar } from "@/components/avatar";
import { AvatarUploader } from "@/components/avatar-uploader";
import { GameCover } from "@/components/game-cover";
import { OnboardingGamePicker } from "@/components/onboarding-game-picker";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { trackProductEvent } from "@/lib/product-events.client";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import { useDemoStore } from "@/modules/demo/store";
import type { DemoProfile } from "@/modules/demo/types";
import {
  LEGACY_ONBOARDING_STEP_KEY,
  onboardingStepKey,
  readOnboardingStep,
} from "@/modules/onboarding/progress";

const TOTAL_STEPS = 6;
const RESERVED_NAMES = new Set([
  "admin",
  "support",
  "moderator",
  "meeplemate",
  "boardgametaste",
]);

export function OnboardingClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const router = useRouter();
  const store = useDemoStore();
  const reduceMotion = useReducedMotion();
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
  const [ownedGames, setOwnedGames] = useState<number[]>(
    store.library
      .filter((entry) => entry.statuses.includes("owned"))
      .map((entry) => entry.gameId),
  );
  const [rankedMechanics, setRankedMechanics] = useState<string[]>(
    store.profile.favoriteMechanics,
  );
  const [error, setError] = useState<string | null>(null);
  const [resumed, setResumed] = useState(false);
  const [stepStorageReady, setStepStorageReady] = useState(false);
  const [draftReady, setDraftReady] = useState(false);
  const [finishing, setFinishing] = useState(false);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [pickerProfile, setPickerProfile] = useState(store.profile);
  const errorRef = useRef<HTMLDivElement>(null);
  const stepHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStep = useRef(0);
  const hydratedDraft = useRef(false);
  const selectedCatalog = useCatalogGames(selectedGames);

  useEffect(() => {
    if (store.hydrated && !hydratedDraft.current) {
      hydratedDraft.current = true;
      setPickerProfile(store.profile);
      setDraft({ ...store.profile, visibility: "private" });
      setSelectedGames(
        store.library
          .filter((entry) => entry.statuses.includes("favorite"))
          .map((entry) => entry.gameId),
      );
      setOwnedGames(
        store.library
          .filter((entry) => entry.statuses.includes("owned"))
          .map((entry) => entry.gameId),
      );
      setRankedMechanics(store.profile.favoriteMechanics);
      setDraftReady(true);
    }
  }, [store.hydrated, store.library, store.profile]);

  const progressKey = store.accountId
    ? onboardingStepKey(store.accountId)
    : null;

  useEffect(() => {
    if (!store.hydrated || !progressKey) return;
    window.localStorage.removeItem(LEGACY_ONBOARDING_STEP_KEY);
    const parsed = readOnboardingStep(
      window.localStorage,
      progressKey,
      TOTAL_STEPS,
    );
    const timer = window.setTimeout(() => {
      if (parsed > 0) {
        setStep(parsed);
        setResumed(true);
      }
      setStepStorageReady(true);
    }, 0);
    return () => window.clearTimeout(timer);
  }, [progressKey, store.hydrated]);

  useEffect(() => {
    if (!progressKey || !stepStorageReady) return;
    window.localStorage.setItem(progressKey, String(step));
  }, [progressKey, step, stepStorageReady]);

  useEffect(() => {
    if (previousStep.current === step) return;
    previousStep.current = step;
    const frame = window.requestAnimationFrame(() => {
      window.scrollTo({
        top: 0,
        behavior: reduceMotion ? "auto" : "smooth",
      });
      stepHeadingRef.current?.focus({ preventScroll: true });
    });
    return () => window.cancelAnimationFrame(frame);
  }, [reduceMotion, step]);

  const usernameState = useMemo(() => {
    if (!/^[a-z0-9_-]{3,30}$/.test(draft.username)) return "invalid";
    if (RESERVED_NAMES.has(draft.username)) return "taken";
    return "available";
  }, [draft.username]);

  const derivedMechanics = useMemo(() => {
    const counts = new Map<string, number>();
    for (const game of selectedCatalog.values()) {
      for (const mechanic of game.mechanics ?? []) {
        counts.set(mechanic, (counts.get(mechanic) ?? 0) + 1);
      }
    }
    return [...counts]
      .sort(
        (left, right) => right[1] - left[1] || left[0].localeCompare(right[0]),
      )
      .map(([mechanic]) => mechanic)
      .slice(0, 10);
  }, [selectedCatalog]);

  const derivedCategories = useMemo(
    () =>
      [
        ...new Set(
          [...selectedCatalog.values()].flatMap(
            (game) => game.categories ?? [],
          ),
        ),
      ].slice(0, 10),
    [selectedCatalog],
  );

  function update<Key extends keyof DemoProfile>(
    key: Key,
    value: DemoProfile[Key],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
    setError(null);
  }

  function next() {
    if (step === 0) {
      if (!avatarUrl) {
        setError("Choose a character or upload a profile image to continue.");
      } else if (!draft.displayName.trim()) {
        setError(m.common.validation.required);
      } else if (usernameState !== "available") {
        setError(
          usernameState === "taken"
            ? m.onboarding.usernameTaken
            : m.onboarding.usernameHint,
        );
      } else {
        store.updateProfile(draft);
        goToStep(1);
        return;
      }
      window.setTimeout(() => errorRef.current?.focus(), 0);
      return;
    }

    if (step === 1 && (selectedGames.length < 3 || selectedGames.length > 5)) {
      setError("Choose at least 3 and no more than 5 games to continue.");
      window.setTimeout(() => errorRef.current?.focus(), 0);
      return;
    }

    if (step === 1) {
      if (
        selectedCatalog.size < selectedGames.length ||
        derivedMechanics.length < 3
      ) {
        setError(
          "We are still loading mechanics for your games. Please wait a moment and continue again.",
        );
        window.setTimeout(() => errorRef.current?.focus(), 0);
        return;
      }
      setRankedMechanics((current) => [
        ...current.filter((mechanic) => derivedMechanics.includes(mechanic)),
        ...derivedMechanics.filter((mechanic) => !current.includes(mechanic)),
      ]);
      goToStep(2);
      return;
    }

    if (step === 2) {
      if (rankedMechanics.length < 3) {
        setError("Choose and rank at least 3 mechanics to continue.");
        window.setTimeout(() => errorRef.current?.focus(), 0);
        return;
      }
      const nextDraft = {
        ...draft,
        favoriteMechanics: rankedMechanics,
        favoriteCategories: derivedCategories,
      };
      setDraft(nextDraft);
      store.updateProfile(nextDraft);
      goToStep(3);
      return;
    }

    store.updateProfile(draft);
    goToStep(step + 1);
  }

  function goToStep(nextStep: number) {
    setError(null);
    setResumed(false);
    setStep(Math.max(0, Math.min(TOTAL_STEPS - 1, nextStep)));
  }

  function toggleGame(gameId: number) {
    if (!selectedGames.includes(gameId) && selectedGames.length >= 5) {
      setError("You can choose up to 5 favorite games.");
      return;
    }
    store.toggleStatus(gameId, "favorite");
    setSelectedGames((current) =>
      current.includes(gameId)
        ? current.filter((id) => id !== gameId)
        : [...current, gameId],
    );
    setError(null);
  }

  function clearFavoriteGames() {
    selectedGames.forEach((gameId) => store.toggleStatus(gameId, "favorite"));
    setSelectedGames([]);
    setRankedMechanics([]);
    setError(null);
  }

  function toggleOwnedGame(gameId: number) {
    store.toggleStatus(gameId, "owned");
    setOwnedGames((current) =>
      current.includes(gameId)
        ? current.filter((id) => id !== gameId)
        : [...current, gameId],
    );
    setError(null);
  }

  function clearOwnedGames() {
    ownedGames.forEach((gameId) => store.toggleStatus(gameId, "owned"));
    setOwnedGames([]);
    setError(null);
  }

  function moveMechanic(index: number, direction: -1 | 1) {
    setRankedMechanics((current) => {
      const target = index + direction;
      if (target < 0 || target >= current.length) return current;
      const next = [...current];
      [next[index], next[target]] = [next[target]!, next[index]!];
      return next;
    });
  }

  async function finish() {
    setFinishing(true);
    setError(null);
    const completed = await store.completeOnboarding(
      draft,
      selectedGames,
      ownedGames,
    );
    if (!completed) {
      setFinishing(false);
      setError(m.common.states.error);
      window.setTimeout(() => errorRef.current?.focus(), 0);
      return;
    }
    if (progressKey) window.localStorage.removeItem(progressKey);
    if (store.dataMode === "supabase" && store.authenticated) {
      trackProductEvent("onboarding_completed", {
        starterGames: selectedGames.length,
      });
    }
    router.push(localizedPath(locale, "/home"));
  }

  const titles = [
    "Make your profile yours",
    "Choose 3–5 games you enjoy",
    "Rank the mechanics you like",
    "Which games do you own?",
    m.onboarding.playStyleTitle,
    m.onboarding.privacyPreviewTitle,
  ];
  const descriptions = [
    "Choose a friendly character or upload your own photo, then pick the name people will see.",
    "Start with suggestions or search the full catalog. These become your favorite games.",
    "We found these mechanics in your chosen games. Put your favorites first; the top three appear as profile badges.",
    "Add as many owned games as you like, or continue with none. Your collection stays separate from favorites and plays.",
    m.onboarding.preferencesDescription,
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
          className="border-line bg-surface shadow-card rounded-[2rem] border p-6 sm:p-8"
        >
          <p className="text-muted font-bold">{m.common.states.loading}</p>
          <div className="mt-5 grid animate-pulse gap-4 motion-reduce:animate-none">
            <span className="bg-surface-strong h-10 w-2/3 rounded-xl" />
            <span className="bg-surface-strong h-12 rounded-xl" />
            <span className="bg-surface-strong h-12 rounded-xl" />
          </div>
        </div>
      </main>
    );
  }

  if (store.accountIssue === "deletion-pending") {
    return (
      <main className="mx-auto w-full max-w-3xl px-4 py-16 sm:px-6">
        <section className="border-line bg-surface rounded-[2rem] border p-8 shadow-sm sm:p-12">
          <h1 className="font-display text-3xl font-black tracking-tight sm:text-4xl">
            {m.onboarding.deletionPendingTitle}
          </h1>
          <p className="text-muted mt-4 max-w-2xl text-lg leading-8">
            {m.onboarding.deletionPendingDescription}
          </p>
          <a
            className="bg-accent text-accent-foreground mt-8 inline-flex min-h-12 items-center rounded-2xl px-5 font-bold"
            href={`${localizedPath(locale, "/settings")}?section=account`}
          >
            {m.onboarding.deletionPendingAction}
          </a>
        </section>
      </main>
    );
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
      <div className="flex items-center justify-between gap-4">
        <div>
          <p className="text-brand text-sm font-black">
            {m.onboarding.progress
              .replace("{current}", String(step + 1))
              .replace("{total}", String(TOTAL_STEPS))}
          </p>
          <p className="text-muted mt-1 flex items-center gap-1.5 text-xs font-semibold">
            <CheckCircle2 aria-hidden="true" className="text-brand size-3.5" />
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
        <div
          role="status"
          className="bg-brand-soft text-brand-ink mt-5 rounded-2xl px-4 py-3 text-sm font-semibold"
        >
          {m.onboarding.resumeNotice}
        </div>
      )}

      <section className="border-line bg-surface shadow-card mt-6 rounded-[2rem] border p-5 sm:p-8">
        <h1
          ref={stepHeadingRef}
          tabIndex={-1}
          className="focus-visible:outline-brand rounded-lg text-3xl font-black tracking-[-0.045em] text-balance outline-none focus-visible:outline-3 sm:text-4xl"
        >
          {titles[step]}
        </h1>
        <p className="text-muted mt-2 max-w-2xl leading-7 text-pretty">
          {descriptions[step]}
        </p>

        {error && (
          <div
            ref={errorRef}
            tabIndex={-1}
            role="alert"
            className="border-danger/30 bg-danger-soft text-danger focus:ring-danger/20 mt-5 rounded-2xl border px-4 py-3 text-sm font-semibold outline-none focus:ring-3"
          >
            {error}
          </div>
        )}

        <AnimatePresence mode="wait" initial={false}>
          <motion.div
            key={step}
            initial={reduceMotion ? false : { opacity: 0, x: 18 }}
            animate={{ opacity: 1, x: 0 }}
            exit={reduceMotion ? undefined : { opacity: 0, x: -12 }}
            transition={{ duration: reduceMotion ? 0 : 0.28, ease: "easeOut" }}
          >
            {step === 0 && (
              <div className="mt-7 grid gap-5">
                <AvatarUploader
                  locale={locale}
                  displayName={draft.displayName}
                  onAvatarUrlChange={setAvatarUrl}
                />
                <label className="grid gap-2 text-sm font-bold">
                  {m.onboarding.displayNameLabel}{" "}
                  <span className="text-danger">*</span>
                  <input
                    autoFocus
                    value={draft.displayName}
                    onChange={(event) =>
                      update("displayName", event.target.value)
                    }
                    maxLength={80}
                    className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 rounded-xl border px-3 outline-none focus:ring-3"
                  />
                </label>
                <label className="grid gap-2 text-sm font-bold">
                  {m.onboarding.usernameLabel}{" "}
                  <span className="text-danger">*</span>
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
                      maxLength={30}
                      aria-describedby="username-state"
                      className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 w-full rounded-xl border pr-3 pl-8 outline-none focus:ring-3"
                    />
                  </span>
                  <span
                    id="username-state"
                    className={cn(
                      "font-normal",
                      usernameState === "available"
                        ? "text-brand"
                        : "text-muted",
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
                  {m.onboarding.bioLabel}{" "}
                  <span className="text-muted font-normal">
                    ({m.common.labels.optional})
                  </span>
                  <textarea
                    value={draft.bio}
                    onChange={(event) => update("bio", event.target.value)}
                    rows={4}
                    maxLength={300}
                    className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 resize-y rounded-xl border p-3 outline-none focus:ring-3"
                  />
                </label>
              </div>
            )}

            {step === 4 && (
              <div className="mt-7 grid gap-7">
                <fieldset>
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
                          checked={draft.experience === value}
                          onChange={() => update("experience", value)}
                          className="accent-brand size-4"
                        />
                        {label}
                      </label>
                    ))}
                  </div>
                </fieldset>
                <fieldset>
                  <legend className="font-black">
                    {m.onboarding.playStyleLabel}
                  </legend>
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
                          className="accent-brand size-4"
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
                      value={
                        draft.preferredPlayers[0] === 9 &&
                        draft.preferredPlayers[1] === 99
                          ? "9-plus"
                          : `${draft.preferredPlayers[0]}-${draft.preferredPlayers[1]}`
                      }
                      onChange={(event) => {
                        if (event.target.value === "9-plus") {
                          update("preferredPlayers", [9, 99]);
                          return;
                        }
                        const [min, max] = event.target.value
                          .split("-")
                          .map(Number);
                        update("preferredPlayers", [min!, max!]);
                      }}
                      className="border-strong bg-canvas focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                    >
                      <option value="1-2">1–2</option>
                      <option value="2-4">2–4</option>
                      <option value="3-6">3–6</option>
                      <option value="5-8">5–8</option>
                      <option value="9-plus">9+</option>
                    </select>
                  </label>
                  <label className="grid gap-2 text-sm font-bold">
                    {m.onboarding.durationLabel}
                    <select
                      value={`${draft.preferredDuration[0]}-${draft.preferredDuration[1]}`}
                      onChange={(event) => {
                        const [min, max] = event.target.value
                          .split("-")
                          .map(Number);
                        update("preferredDuration", [min!, max!]);
                      }}
                      className="border-strong bg-canvas focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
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
                              update("preferredComplexity", [
                                range[0],
                                range[1],
                              ])
                            }
                            className="accent-brand size-4"
                          />
                          {label}
                        </label>
                      );
                    })}
                  </div>
                </fieldset>
              </div>
            )}

            {step === 1 && (
              <OnboardingGamePicker
                key="favorite-games-picker"
                locale={locale}
                profile={pickerProfile}
                selectedGames={selectedGames}
                onToggle={toggleGame}
                onClearSelection={clearFavoriteGames}
                minimum={3}
                maximum={5}
                selectionLabel="favorite game"
              />
            )}

            {step === 2 && (
              <div className="mt-7 grid gap-3">
                <div className="bg-brand-soft text-brand-ink flex items-start gap-3 rounded-2xl p-4">
                  <Sparkles
                    aria-hidden="true"
                    className="mt-0.5 size-5 shrink-0"
                  />
                  <div>
                    <p className="font-black">
                      Your top three become profile badges
                    </p>
                    <p className="mt-1 text-sm leading-6">
                      Use the arrows to move the mechanics that best describe
                      your taste to the top.
                    </p>
                  </div>
                </div>
                <ol className="mt-2 grid gap-2">
                  {rankedMechanics.map((mechanic, index) => (
                    <li
                      key={mechanic}
                      className={cn(
                        "border-line flex min-h-16 items-center gap-3 rounded-2xl border p-3",
                        index < 3
                          ? "bg-brand-soft border-brand/30"
                          : "bg-canvas",
                      )}
                    >
                      <span
                        className={cn(
                          "grid size-9 shrink-0 place-items-center rounded-full text-sm font-black",
                          index < 3
                            ? "bg-brand text-white"
                            : "bg-surface-strong text-muted",
                        )}
                      >
                        {index + 1}
                      </span>
                      <span className="min-w-0 flex-1 font-black">
                        {mechanic}
                      </span>
                      {index < 3 && (
                        <span className="text-brand hidden text-xs font-black uppercase sm:block">
                          Profile badge
                        </span>
                      )}
                      <div className="flex gap-1">
                        <button
                          type="button"
                          disabled={index === 0}
                          onClick={() => moveMechanic(index, -1)}
                          aria-label={`Move ${mechanic} up`}
                          className="hover:bg-surface focus-visible:outline-brand grid size-10 place-items-center rounded-xl disabled:opacity-25"
                        >
                          <ArrowUp aria-hidden="true" className="size-4" />
                        </button>
                        <button
                          type="button"
                          disabled={index === rankedMechanics.length - 1}
                          onClick={() => moveMechanic(index, 1)}
                          aria-label={`Move ${mechanic} down`}
                          className="hover:bg-surface focus-visible:outline-brand grid size-10 place-items-center rounded-xl disabled:opacity-25"
                        >
                          <ArrowDown aria-hidden="true" className="size-4" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ol>
              </div>
            )}

            {step === 3 && (
              <div className="mt-7">
                <div className="border-line bg-canvas flex items-start gap-3 rounded-2xl border p-4">
                  <LibraryBig
                    aria-hidden="true"
                    className="text-brand mt-0.5 size-5 shrink-0"
                  />
                  <div>
                    <p className="font-black">Owned collection</p>
                    <p className="text-muted mt-1 text-sm leading-6">
                      {ownedGames.length === 0
                        ? "No games selected — that is completely fine."
                        : `${ownedGames.length} ${ownedGames.length === 1 ? "game" : "games"} selected.`}
                    </p>
                  </div>
                </div>
                <OnboardingGamePicker
                  key="owned-games-picker"
                  locale={locale}
                  profile={pickerProfile}
                  selectedGames={ownedGames}
                  onToggle={toggleOwnedGame}
                  onClearSelection={clearOwnedGames}
                  minimum={0}
                  selectionLabel="owned game"
                />
              </div>
            )}

            {step === 5 && (
              <div className="mt-7 grid gap-5 lg:grid-cols-[1fr_17rem]">
                <div className="border-line bg-canvas rounded-3xl border p-5">
                  <div className="flex items-center gap-3">
                    <Avatar
                      displayName={draft.displayName}
                      url={avatarUrl}
                      className="size-14 text-lg"
                    />
                    <div>
                      <h2 className="text-xl font-black">
                        {draft.displayName}
                      </h2>
                      <p className="text-muted text-sm font-semibold">
                        @{draft.username}
                      </p>
                    </div>
                  </div>
                  <p className="text-muted mt-4 leading-7 text-pretty">
                    {draft.bio}
                  </p>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {selectedGames.slice(0, 5).map((id) => {
                      const game = selectedCatalog.get(id);
                      return game ? (
                        <div
                          key={id}
                          className="border-line bg-surface flex items-center gap-2 rounded-xl border p-1.5 pr-3"
                        >
                          <GameCover game={game} className="w-9 rounded-lg" />
                          <span className="max-w-32 truncate text-xs font-bold">
                            {game.title}
                          </span>
                        </div>
                      ) : null;
                    })}
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2">
                    {draft.favoriteMechanics
                      .slice(0, 3)
                      .map((mechanic, index) => (
                        <span
                          key={mechanic}
                          className="bg-brand-soft text-brand-ink inline-flex items-center gap-2 rounded-full px-3 py-1.5 text-xs font-black"
                        >
                          <span className="bg-brand grid size-5 place-items-center rounded-full text-white">
                            {index + 1}
                          </span>
                          {mechanic}
                        </span>
                      ))}
                  </div>
                </div>
                <div className="grid content-start gap-3">
                  <label className="border-line bg-surface flex cursor-pointer items-start gap-3 rounded-2xl border p-4">
                    <input
                      type="checkbox"
                      checked={draft.openToInvites}
                      onChange={(event) =>
                        update("openToInvites", event.target.checked)
                      }
                      className="accent-brand mt-1 size-4"
                    />
                    <span className="font-bold">
                      {m.onboarding.openToInvites}
                    </span>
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
                      className="border-strong bg-canvas focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
                    >
                      <option value="private">
                        {m.common.visibility.private}
                      </option>
                      <option value="unlisted">
                        {m.common.visibility.unlisted}
                      </option>
                      <option value="public">
                        {m.common.visibility.public}
                      </option>
                    </select>
                  </label>
                  <div className="bg-brand-soft text-brand-ink flex items-start gap-2 rounded-2xl p-3 text-sm leading-6">
                    <ShieldCheck
                      aria-hidden="true"
                      className="mt-0.5 size-4 shrink-0"
                    />
                    {m.landing.privacyDescription}
                  </div>
                </div>
              </div>
            )}
          </motion.div>
        </AnimatePresence>

        <div className="border-line mt-8 flex flex-col-reverse gap-3 border-t pt-6 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => goToStep(step - 1)}
            disabled={step === 0}
            className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold focus-visible:outline-3 disabled:invisible"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
            {m.common.actions.back}
          </button>
          <div className="flex flex-col gap-2 sm:flex-row">
            {(step === 3 || step === 4) && (
              <button
                type="button"
                onClick={() => goToStep(step + 1)}
                className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center justify-center rounded-xl px-4 font-bold focus-visible:outline-3"
              >
                {m.common.actions.skip}
              </button>
            )}
            {step < TOTAL_STEPS - 1 ? (
              <button
                type="button"
                onClick={next}
                className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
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
                className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60"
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
