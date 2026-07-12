"use client";

import { Bookmark, Check, Heart } from "lucide-react";

import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";
import type { GameStatus } from "@/modules/demo/types";

const icons = {
  favorite: Heart,
  wantToPlay: Bookmark,
  played: Check,
  owned: Check,
};

export function StatusButton({
  locale,
  gameId,
  status = "wantToPlay",
  compact = false,
}: {
  locale: Locale;
  gameId: number;
  status?: GameStatus;
  compact?: boolean;
}) {
  const m = getMessages(locale);
  const { library, toggleStatus } = useDemoStore();
  const entry = library.find((item) => item.gameId === gameId);
  const active = entry?.statuses.includes(status) ?? false;
  const Icon = icons[status];
  const labels: Record<GameStatus, string> = {
    favorite: m.game.statusFavorite,
    wantToPlay: m.game.statusWantToPlay,
    played: m.game.statusPlayed,
    owned: m.game.statusOwned,
  };

  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={() => toggleStatus(gameId, status)}
      className={cn(
        "inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand",
        active
          ? "border-brand bg-brand-soft text-brand-ink"
          : "border-line bg-surface text-ink hover:border-brand hover:bg-brand-soft",
      )}
    >
      <Icon
        aria-hidden="true"
        className="size-4"
        fill={status === "favorite" && active ? "currentColor" : "none"}
      />
      {!compact && labels[status]}
      {active && <Check aria-hidden="true" className="size-3.5" />}
    </button>
  );
}
