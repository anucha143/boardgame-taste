"use client";

import { CheckCircle2, Plus, RotateCcw, Save, X } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useRef, useState } from "react";

import { GameCover } from "@/components/game-cover";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { DEMO_GAMES, getDemoGame } from "@/modules/demo/data";
import { useDemoStore } from "@/modules/demo/store";
import type { DemoPlay } from "@/modules/demo/types";

interface ParticipantDraft {
  id: string;
  name: string;
  result: string;
  isWinner: boolean;
}

interface PlayDraft {
  gameId: string;
  playedOn: string;
  duration: string;
  playerCount: string;
  location: string;
  result: string;
  note: string;
  participants: ParticipantDraft[];
}

type Errors = Partial<Record<keyof PlayDraft, string>>;

function todayInTimeZone(timeZone: string) {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
}

function draftKey(locale: Locale, playId?: string) {
  return `meeplemate-play-draft-${locale}-${playId ?? "new"}`;
}

function initialDraft(
  timeZone: string,
  initialGameId?: number,
  play?: DemoPlay,
): PlayDraft {
  return {
    gameId: String(play?.gameId ?? initialGameId ?? ""),
    playedOn: play?.playedOn ?? todayInTimeZone(timeZone),
    duration: play?.durationMinutes ? String(play.durationMinutes) : "",
    playerCount: play?.playerCount ? String(play.playerCount) : "",
    location: play?.location ?? "",
    result: play?.result ?? "",
    note: play?.note ?? "",
    participants: (play?.participants ?? []).map((participant) => ({
      id: participant.id,
      name: participant.name,
      result: participant.result ?? "",
      isWinner: participant.isWinner ?? false,
    })),
  };
}

export function PlayForm({
  locale,
  initialGameId,
  initialGame,
  initialPlay,
}: {
  locale: Locale;
  initialGameId?: number;
  initialGame?: { bggId: number; title: string; year: number | null };
  initialPlay?: DemoPlay;
}) {
  const m = getMessages(locale);
  const { addPlay, updatePlay, profile } = useDemoStore();
  const [draft, setDraft] = useState<PlayDraft>(() =>
    initialDraft(profile.timeZone, initialGameId, initialPlay),
  );
  const [errors, setErrors] = useState<Errors>({});
  const [restored, setRestored] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [saveError, setSaveError] = useState("");
  const errorSummaryRef = useRef<HTMLDivElement>(null);
  const selectedGame =
    getDemoGame(Number(draft.gameId)) ??
    (initialGame?.bggId === Number(draft.gameId) ? initialGame : undefined);
  const availableGames =
    initialGame && !getDemoGame(initialGame.bggId)
      ? [...DEMO_GAMES, initialGame]
      : DEMO_GAMES;

  useEffect(() => {
    const stored = window.localStorage.getItem(draftKey(locale, initialPlay?.id));
    if (!stored || initialGameId || initialPlay) return;
    const timer = window.setTimeout(() => {
      try {
        const parsed = JSON.parse(stored) as PlayDraft;
        parsed.participants ??= [];
        if (
          parsed.gameId ||
          parsed.duration ||
          parsed.location ||
          parsed.result ||
          parsed.note
        ) {
          setDraft(parsed);
          setRestored(true);
        }
      } catch {
        window.localStorage.removeItem(draftKey(locale));
      }
    }, 0);
    return () => window.clearTimeout(timer);
  }, [initialGameId, initialPlay, locale]);

  useEffect(() => {
    if (!savedId) {
      window.localStorage.setItem(
        draftKey(locale, initialPlay?.id),
        JSON.stringify(draft),
      );
    }
  }, [draft, initialPlay?.id, locale, savedId]);

  function update<Key extends keyof PlayDraft>(key: Key, value: PlayDraft[Key]) {
    setDraft((current) => ({ ...current, [key]: value }));
    setErrors((current) => ({ ...current, [key]: undefined }));
  }

  function addParticipant() {
    update("participants", [
      ...draft.participants,
      {
        id: globalThis.crypto.randomUUID(),
        name: "",
        result: "",
        isWinner: false,
      },
    ]);
  }

  function updateParticipant(
    id: string,
    patch: Partial<Omit<ParticipantDraft, "id">>,
  ) {
    update(
      "participants",
      draft.participants.map((participant) =>
        participant.id === id ? { ...participant, ...patch } : participant,
      ),
    );
  }

  function removeParticipant(id: string) {
    update(
      "participants",
      draft.participants.filter((participant) => participant.id !== id),
    );
  }

  function validate(): Errors {
    const next: Errors = {};
    if (!draft.gameId) next.gameId = m.common.validation.required;
    if (!draft.playedOn) next.playedOn = m.common.validation.required;
    if (draft.playedOn > todayInTimeZone(profile.timeZone))
      next.playedOn = m.play.futureDateError;
    if (draft.duration && Number(draft.duration) <= 0)
      next.duration = m.play.positiveNumberError;
    if (draft.playerCount && Number(draft.playerCount) <= 0)
      next.playerCount = m.play.positiveNumberError;
    return next;
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting) return;
    const nextErrors = validate();
    if (Object.keys(nextErrors).length > 0) {
      setErrors(nextErrors);
      window.setTimeout(() => errorSummaryRef.current?.focus(), 0);
      return;
    }

    setSubmitting(true);
    setSaveError("");
    const input = {
      gameId: Number(draft.gameId),
      playedOn: draft.playedOn,
      durationMinutes: draft.duration ? Number(draft.duration) : undefined,
      playerCount: draft.playerCount
        ? Number(draft.playerCount)
        : draft.participants.length || undefined,
      location: draft.location.trim() || undefined,
      result: draft.result.trim() || undefined,
      note: draft.note.trim() || undefined,
      participants: draft.participants
        .filter((participant) => participant.name.trim())
        .map((participant) => {
          const name = participant.name.trim();
          return {
            id: participant.id,
            name,
            ...(participant.result.trim()
              ? { result: participant.result.trim() }
              : {}),
            ...(participant.isWinner ? { isWinner: true } : {}),
          };
        }),
    } satisfies Omit<DemoPlay, "id">;
    try {
      if (initialPlay) {
        updatePlay(initialPlay.id, input);
        setSavedId(initialPlay.id);
      } else {
        const saved = await addPlay(input);
        setSavedId(saved.id);
      }
      window.localStorage.removeItem(draftKey(locale, initialPlay?.id));
    } catch {
      setSaveError(m.play.saveError);
    } finally {
      setSubmitting(false);
    }
  }

  function discardDraft() {
    window.localStorage.removeItem(draftKey(locale));
    setDraft(initialDraft(profile.timeZone, initialGameId, initialPlay));
    setRestored(false);
  }

  if (savedId) {
    const game = selectedGame;
    return (
      <section className="mt-8 rounded-3xl border border-brand/20 bg-surface p-6 text-center shadow-card sm:p-10" aria-live="polite">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        <h2 className="mt-5 text-3xl font-black tracking-[-0.04em]">{m.play.successTitle}</h2>
        <p className="mx-auto mt-2 max-w-lg leading-7 text-muted">{m.play.successDescription}</p>
        {game && (
          <div className="mx-auto mt-6 flex max-w-sm items-center gap-3 rounded-2xl bg-surface-strong p-3 text-left">
            <GameCover game={game} className="w-14 shrink-0 rounded-xl" />
            <div>
              <p className="font-black">{game.title}</p>
              <p className="text-sm text-muted">{draft.playedOn}</p>
            </div>
          </div>
        )}
        <div className="mt-7 flex flex-col justify-center gap-2 sm:flex-row">
          <Link href={localizedPath(locale, "/plays")} className="inline-flex min-h-11 items-center justify-center rounded-xl bg-brand px-4 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
            {m.play.viewPlay}
          </Link>
          <button type="button" onClick={() => { setSavedId(null); setDraft((current) => ({ ...current, playedOn: todayInTimeZone(profile.timeZone), duration: "", location: "", result: "", note: "" })); }} className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-4 font-bold hover:bg-surface-strong focus-visible:outline-3 focus-visible:outline-brand">
            {m.play.logAnother}
          </button>
        </div>
      </section>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="mt-8 grid gap-6 lg:grid-cols-[1fr_20rem] lg:items-start">
      <div className="grid gap-5">
        {saveError && (
          <div
            role="alert"
            className="rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-semibold text-danger"
          >
            {saveError}
          </div>
        )}
        {restored && (
          <div className="flex flex-col gap-3 rounded-2xl border border-warning-strong/40 bg-warning-soft px-4 py-3 sm:flex-row sm:items-center sm:justify-between" role="status">
            <p className="text-sm font-semibold text-warning-ink">{m.play.draftRecovered}</p>
            <button type="button" onClick={discardDraft} className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-warning-ink hover:bg-white/50 focus-visible:outline-3 focus-visible:outline-brand">
              <RotateCcw aria-hidden="true" className="size-4" />
              {m.play.discardDraft}
            </button>
          </div>
        )}

        {Object.keys(errors).length > 0 && (
          <div ref={errorSummaryRef} tabIndex={-1} role="alert" className="rounded-2xl border border-danger/30 bg-danger-soft px-4 py-3 text-sm font-semibold text-danger outline-none focus:ring-3 focus:ring-danger/20">
            {m.common.validation.fixErrors}
          </div>
        )}

        <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-6">
          <h2 className="text-xl font-black tracking-[-0.025em]">{m.play.gameLabel}</h2>
          <label htmlFor="play-game" className="mt-5 block text-sm font-bold">
            {m.play.gameLabel} <span className="text-danger">*</span>
          </label>
          <select
            id="play-game"
            value={draft.gameId}
            onChange={(event) => update("gameId", event.target.value)}
            aria-invalid={Boolean(errors.gameId)}
            aria-describedby={errors.gameId ? "play-game-error" : undefined}
            className="mt-2 min-h-12 w-full rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
          >
            <option value="">{m.play.gamePlaceholder}</option>
            {availableGames.map((game) => (
              <option value={game.bggId} key={game.bggId}>
                {game.title} ({game.year})
              </option>
            ))}
          </select>
          {errors.gameId && <p id="play-game-error" className="mt-2 text-sm font-semibold text-danger">{errors.gameId}</p>}

          <div className="mt-5 grid gap-4 sm:grid-cols-3">
            <label className="grid gap-2 text-sm font-bold">
              {m.play.dateLabel} <span className="text-danger">*</span>
              <input type="date" value={draft.playedOn} max={todayInTimeZone(profile.timeZone)} onChange={(event) => update("playedOn", event.target.value)} aria-invalid={Boolean(errors.playedOn)} aria-describedby={errors.playedOn ? "played-on-error" : undefined} className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18" />
              {errors.playedOn && <span id="played-on-error" className="font-semibold text-danger">{errors.playedOn}</span>}
            </label>
            <label className="grid gap-2 text-sm font-bold">
              {m.play.durationLabel} <span className="font-normal text-muted">({m.common.labels.optional})</span>
              <span className="relative">
                <input type="number" inputMode="numeric" min="1" max="1440" value={draft.duration} onChange={(event) => update("duration", event.target.value)} aria-invalid={Boolean(errors.duration)} aria-describedby={errors.duration ? "duration-error" : undefined} className="min-h-12 w-full rounded-xl border border-strong bg-canvas px-3 pr-16 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18" />
                <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-muted">{m.play.durationMinutes}</span>
              </span>
              {errors.duration && <span id="duration-error" className="font-semibold text-danger">{errors.duration}</span>}
            </label>
            <label className="grid gap-2 text-sm font-bold">
              {m.play.playerCountLabel} <span className="font-normal text-muted">({m.common.labels.optional})</span>
              <input type="number" inputMode="numeric" min="1" max="99" value={draft.playerCount} onChange={(event) => update("playerCount", event.target.value)} aria-invalid={Boolean(errors.playerCount)} aria-describedby={errors.playerCount ? "players-error" : undefined} className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18" />
              {errors.playerCount && <span id="players-error" className="font-semibold text-danger">{errors.playerCount}</span>}
            </label>
          </div>
        </section>

        <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-6">
          <h2 className="text-xl font-black tracking-[-0.025em]">{m.play.playersSection}</h2>
          <p className="mt-1 text-sm leading-6 text-muted">{m.play.playersHint}</p>
          <div className="mt-5 grid gap-3">
            {draft.participants.map((participant, index) => (
              <fieldset
                key={participant.id}
                className="rounded-2xl border border-line bg-canvas p-3"
              >
                <legend className="px-1 text-sm font-black">
                  {m.play.participantName} {index + 1}
                </legend>
                <div className="grid gap-3 sm:grid-cols-[1fr_1fr_auto] sm:items-end">
                  <label className="grid gap-1.5 text-sm font-bold">
                    {m.play.participantName}
                    <input
                      value={participant.name}
                      maxLength={80}
                      onChange={(event) =>
                        updateParticipant(participant.id, {
                          name: event.target.value,
                        })
                      }
                      placeholder={m.play.participantPlaceholder}
                      className="min-h-11 rounded-xl border border-strong bg-surface px-3 outline-none focus:border-brand"
                    />
                  </label>
                  <label className="grid gap-1.5 text-sm font-bold">
                    {m.play.participantResult}
                    <input
                      value={participant.result}
                      maxLength={300}
                      onChange={(event) =>
                        updateParticipant(participant.id, {
                          result: event.target.value,
                        })
                      }
                      className="min-h-11 rounded-xl border border-strong bg-surface px-3 outline-none focus:border-brand"
                    />
                  </label>
                  <div className="flex items-center gap-2">
                    <label className="flex min-h-11 cursor-pointer items-center gap-2 rounded-xl px-2 text-sm font-bold">
                      <input
                        type="checkbox"
                        checked={participant.isWinner}
                        onChange={(event) =>
                          updateParticipant(participant.id, {
                            isWinner: event.target.checked,
                          })
                        }
                        className="size-4 accent-brand"
                      />
                      {m.play.participantWinner}
                    </label>
                    <button
                      type="button"
                      onClick={() => removeParticipant(participant.id)}
                      aria-label={`${m.play.removeParticipant} ${index + 1}`}
                      className="grid size-11 place-items-center rounded-xl text-danger hover:bg-danger-soft focus-visible:outline-3 focus-visible:outline-brand"
                    >
                      <X aria-hidden="true" className="size-4" />
                    </button>
                  </div>
                </div>
              </fieldset>
            ))}
            <button
              type="button"
              onClick={addParticipant}
              disabled={draft.participants.length >= 99}
              className="inline-flex min-h-11 w-fit items-center gap-2 rounded-xl border border-line px-3 text-sm font-bold hover:border-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand disabled:opacity-60"
            >
              <Plus aria-hidden="true" className="size-4" />
              {m.play.addParticipant}
            </button>
          </div>
          <label className="mt-5 grid gap-2 text-sm font-bold">
            {m.play.resultLabel} <span className="font-normal text-muted">({m.common.labels.optional})</span>
            <input type="text" maxLength={120} value={draft.result} onChange={(event) => update("result", event.target.value)} className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18" />
          </label>
          <label className="mt-5 grid gap-2 text-sm font-bold">
            {m.play.locationLabel} <span className="font-normal text-muted">({m.common.labels.optional})</span>
            <input
              type="text"
              maxLength={120}
              value={draft.location}
              onChange={(event) => update("location", event.target.value)}
              className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
            />
            <span className="font-normal leading-5 text-muted">
              {m.play.locationHint}
            </span>
          </label>
          <label className="mt-5 grid gap-2 text-sm font-bold">
            {m.play.noteLabel} <span className="font-normal text-muted">({m.common.labels.optional})</span>
            <textarea rows={4} maxLength={1000} value={draft.note} onChange={(event) => update("note", event.target.value)} className="resize-y rounded-xl border border-strong bg-canvas p-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18" />
          </label>
        </section>
      </div>

      <aside className="rounded-3xl border border-line bg-surface p-5 shadow-xs lg:sticky lg:top-24">
        <h2 className="text-lg font-black">{m.play.reviewTitle}</h2>
        {draft.gameId && selectedGame ? (
          <div className="mt-4 flex items-center gap-3 rounded-2xl bg-surface-strong p-3">
            <GameCover game={selectedGame} className="w-14 shrink-0 rounded-xl" />
            <div className="min-w-0">
              <p className="truncate font-black">{selectedGame.title}</p>
              <p className="text-sm text-muted">{draft.playedOn}</p>
            </div>
          </div>
        ) : (
          <p className="mt-3 text-sm leading-6 text-muted">{m.play.emptyDescription}</p>
        )}
        <button type="submit" disabled={submitting} className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-2xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:cursor-wait disabled:opacity-60">
          <Save aria-hidden="true" className="size-5" />
          {submitting ? m.play.saving : m.play.save}
        </button>
        <p className="mt-3 text-center text-xs leading-5 text-muted">{m.game.personalNoteHint}</p>
      </aside>
    </form>
  );
}
