"use client";

import { useState } from "react";

import { StatusButton } from "@/components/status-button";
import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";
import type { GameStatus } from "@/modules/demo/types";

const statusOrder: GameStatus[] = [
  "favorite",
  "wantToPlay",
  "played",
  "owned",
  "wantToBuy",
  "learning",
  "disliked",
];

export function GameStatusPicker({
  locale,
  gameId,
  className,
}: {
  locale: Locale;
  gameId: number;
  className?: string;
}) {
  const m = getMessages(locale);
  const { library } = useDemoStore();
  const [open, setOpen] = useState(false);
  const entry = library.find((item) => item.gameId === gameId);
  const activeCount = entry?.statuses.length ?? 0;

  return (
    <div className={cn("min-w-0", className)}>
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((current) => !current)}
        className="border-line bg-canvas hover:border-brand hover:bg-brand-soft focus-visible:outline-brand flex min-h-11 w-full items-center gap-2 rounded-xl border px-3 text-sm font-bold focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        <span className="flex-1 text-left">
          {activeCount > 0 ? m.game.editStatuses : m.game.saveGame}
        </span>
        {activeCount > 0 && (
          <span className="bg-brand-soft text-brand-ink grid min-w-6 place-items-center rounded-full px-1.5 py-0.5 text-xs">
            {activeCount}
          </span>
        )}
        <span aria-hidden="true">{open ? "−" : "+"}</span>
      </button>
      {open && (
        <div className="border-line bg-canvas mt-2 rounded-2xl border p-3 shadow-sm">
          <p className="text-muted text-xs leading-5">{m.game.statusHelp}</p>
          <div
            className="mt-3 grid gap-2"
            role="group"
            aria-label={m.game.statusChoices}
          >
            {statusOrder.map((status) => (
              <StatusButton
                key={status}
                locale={locale}
                gameId={gameId}
                status={status}
                className="w-full justify-start text-left"
              />
            ))}
          </div>
          <button
            type="button"
            onClick={() => setOpen(false)}
            className="text-brand hover:bg-brand-soft focus-visible:outline-brand mt-2 min-h-10 w-full rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
          >
            {m.common.actions.done}
          </button>
        </div>
      )}
    </div>
  );
}
