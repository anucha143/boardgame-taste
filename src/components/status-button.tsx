"use client";

import {
  Bookmark,
  Check,
  EyeOff,
  GraduationCap,
  Heart,
  ShoppingCart,
} from "lucide-react";

import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";
import type { GameStatus } from "@/modules/demo/types";

const icons = {
  favorite: Heart,
  wantToPlay: Bookmark,
  played: Check,
  owned: Check,
  wantToBuy: ShoppingCart,
  learning: GraduationCap,
  disliked: EyeOff,
};

export function StatusButton({
  locale,
  gameId,
  status = "wantToPlay",
  compact = false,
  className,
  onToggle,
}: {
  locale: Locale;
  gameId: number;
  status?: GameStatus;
  compact?: boolean;
  className?: string;
  onToggle?: (active: boolean) => void;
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
    wantToBuy: m.game.statusWantToBuy,
    learning: m.game.statusLearning,
    disliked: m.game.statusNotInterested,
  };

  return (
    <button
      type="button"
      aria-pressed={active}
      aria-label={compact ? labels[status] : undefined}
      onClick={() => {
        if (!active) requestLibraryHydration(gameId);
        toggleStatus(gameId, status);
        onToggle?.(!active);
      }}
      className={cn(
        "focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3.5 text-sm font-bold transition-colors focus-visible:outline-3 focus-visible:outline-offset-2",
        active
          ? "border-brand bg-brand-soft text-brand-ink"
          : "border-line bg-surface text-ink hover:border-brand hover:bg-brand-soft",
        className,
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

function requestLibraryHydration(bggId: number) {
  void fetch("/api/catalog/hydration", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ bggId, source: "library" }),
    keepalive: true,
  }).catch(() => undefined);
}
