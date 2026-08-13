"use client";

import {
  ArrowLeft,
  ArrowRight,
  Clock3,
  Gamepad2,
  LibraryBig,
  Sparkles,
} from "lucide-react";
import { useState } from "react";

import { GameCover } from "@/components/game-cover";
import { cn } from "@/lib/utils";
import { DEMO_GAMES } from "@/modules/demo/data";

const SLIDE_COUNT = 3;

export function LandingPreviewCarousel() {
  const [slide, setSlide] = useState(0);

  function move(direction: -1 | 1) {
    setSlide((current) => (current + direction + SLIDE_COUNT) % SLIDE_COUNT);
  }

  return (
    <section
      aria-label="BoardgameTaste feature preview"
      className="border-line bg-surface shadow-card rounded-[2rem] border p-4 sm:p-6"
    >
      <div className="border-line flex items-start justify-between gap-3 border-b pb-4">
        <div>
          <p className="text-brand text-xs font-black tracking-[0.1em] uppercase">
            Product preview
          </p>
          <h2 className="mt-1 text-xl font-black tracking-[-0.03em]">
            {
              [
                "Find a game for tonight",
                "Show your board game taste",
                "Share the games you own",
              ][slide]
            }
          </h2>
        </div>
        <div className="flex gap-1">
          <button
            type="button"
            onClick={() => move(-1)}
            aria-label="Previous preview"
            className="text-muted hover:bg-brand-soft hover:text-brand focus-visible:outline-brand grid size-10 place-items-center rounded-xl focus-visible:outline-3"
          >
            <ArrowLeft aria-hidden="true" className="size-4" />
          </button>
          <button
            type="button"
            onClick={() => move(1)}
            aria-label="Next preview"
            className="text-muted hover:bg-brand-soft hover:text-brand focus-visible:outline-brand grid size-10 place-items-center rounded-xl focus-visible:outline-3"
          >
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>

      <div className="min-h-[23rem]" aria-live="polite">
        {slide === 0 && <FinderPreview />}
        {slide === 1 && <TasteProfilePreview />}
        {slide === 2 && <OwnedCollectionPreview />}
      </div>

      <div className="mt-4 flex items-center justify-between gap-4">
        <p className="text-muted text-xs font-semibold">
          Use the arrows to explore all three features.
        </p>
        <div className="flex gap-2" aria-label="Choose preview">
          {Array.from({ length: SLIDE_COUNT }, (_, index) => (
            <button
              key={index}
              type="button"
              onClick={() => setSlide(index)}
              aria-label={`Show preview ${index + 1}`}
              aria-current={slide === index ? "true" : undefined}
              className={cn(
                "focus-visible:outline-brand h-2.5 rounded-full transition-[width,background-color] focus-visible:outline-3 focus-visible:outline-offset-2",
                slide === index ? "bg-brand w-8" : "bg-line w-2.5",
              )}
            />
          ))}
        </div>
      </div>
    </section>
  );
}

function FinderPreview() {
  const game = DEMO_GAMES[2]!;
  return (
    <div>
      <div className="mt-4 flex flex-wrap gap-2">
        {["4 players", "30–60 min", "Medium weight"].map((filter) => (
          <span
            key={filter}
            className="border-brand/20 bg-brand-soft text-brand-ink rounded-full border px-3 py-1.5 text-xs font-bold"
          >
            {filter}
          </span>
        ))}
      </div>
      <div className="mt-5 grid grid-cols-[7.5rem_minmax(0,1fr)] gap-5 sm:grid-cols-[8rem_minmax(0,1fr)]">
        <GameCover game={game} preferThumbnail unoptimized />
        <div className="flex min-w-0 flex-col py-1">
          <p className="text-brand text-xs font-bold uppercase">
            Example match
          </p>
          <h3 className="mt-2 text-2xl leading-tight font-black tracking-[-0.04em]">
            {game.title}
          </h3>
          <p className="text-muted mt-2 text-sm leading-6">
            Fits four players, takes under an hour, and is easy to teach.
          </p>
          <div className="text-muted mt-auto flex gap-4 pt-4 text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5">
              <Clock3 aria-hidden="true" className="size-3.5" /> 30–45 min
            </span>
            <span>BGG 7.9</span>
          </div>
        </div>
      </div>
      <div className="bg-surface-strong mt-5 rounded-2xl px-4 py-3">
        <p className="font-bold">What the game is about</p>
        <p className="text-muted mt-1 text-sm leading-6">{game.description}</p>
      </div>
    </div>
  );
}

function TasteProfilePreview() {
  const games = [DEMO_GAMES[1]!, DEMO_GAMES[0]!, DEMO_GAMES[2]!];
  return (
    <div>
      <div className="mt-5 flex items-center gap-3">
        <span className="bg-brand-soft text-brand grid size-12 place-items-center rounded-full">
          <Gamepad2 aria-hidden="true" className="size-6" />
        </span>
        <div>
          <p className="font-black">Your taste profile</p>
          <p className="text-muted text-sm">Recent plays and what you enjoy</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {games.map((game) => (
          <div key={game.bggId}>
            <GameCover
              game={game}
              className="w-full"
              preferThumbnail
              unoptimized
            />
            <p className="mt-1.5 truncate text-xs font-black">{game.title}</p>
          </div>
        ))}
      </div>
      <div className="bg-surface-strong mt-5 rounded-2xl p-4">
        <p className="text-brand flex items-center gap-2 text-xs font-black tracking-[0.08em] uppercase">
          <Sparkles aria-hidden="true" className="size-4" /> Top mechanics
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          {["Tile Placement", "Set Collection", "Open Drafting"].map(
            (mechanic, index) => (
              <span
                key={mechanic}
                className="bg-surface border-line inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-bold"
              >
                <span className="bg-brand text-canvas grid size-5 place-items-center rounded-full text-[0.65rem]">
                  {index + 1}
                </span>
                {mechanic}
              </span>
            ),
          )}
        </div>
      </div>
    </div>
  );
}

function OwnedCollectionPreview() {
  const games = [DEMO_GAMES[0]!, DEMO_GAMES[1]!, DEMO_GAMES[4]!];
  return (
    <div>
      <div className="mt-5 flex items-center gap-3">
        <span className="bg-accent-soft text-accent grid size-12 place-items-center rounded-2xl">
          <LibraryBig aria-hidden="true" className="size-6" />
        </span>
        <div>
          <p className="font-black">Your game collection</p>
          <p className="text-muted text-sm">One link for every game you own</p>
        </div>
      </div>
      <div className="mt-5 grid grid-cols-3 gap-3">
        {games.map((game) => (
          <div key={game.bggId} className="min-w-0">
            <GameCover
              game={game}
              className="w-full"
              preferThumbnail
              unoptimized
            />
            <p className="mt-2 truncate text-xs font-black">{game.title}</p>
          </div>
        ))}
      </div>
      <div className="border-line mt-5 flex items-center justify-between gap-4 rounded-2xl border px-4 py-3">
        <div>
          <p className="font-black">3 games owned</p>
          <p className="text-muted text-xs">
            Separate from favorites and plays
          </p>
        </div>
        <span className="bg-brand-soft text-brand-ink rounded-full px-3 py-1.5 text-xs font-bold">
          Shareable
        </span>
      </div>
    </div>
  );
}
