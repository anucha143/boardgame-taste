import { cn, getInitials } from "@/lib/utils";
import type { DemoGame } from "@/modules/demo/types";

export function GameCover({
  game,
  className,
  priorityTitle = false,
}: {
  game: DemoGame;
  className?: string;
  priorityTitle?: boolean;
}) {
  return (
    <div
      className={cn(
        "relative isolate aspect-[4/5] overflow-hidden rounded-[1.1rem] border border-black/10 shadow-sm",
        className,
      )}
      style={{
        backgroundColor: game.cover.background,
        color: game.cover.foreground,
      }}
      role="img"
      aria-label={priorityTitle ? game.title : undefined}
      aria-hidden={priorityTitle ? undefined : true}
    >
      <span className="absolute -right-7 -top-7 size-24 rounded-full border-[14px] border-current opacity-15" />
      <span className="absolute -bottom-8 -left-8 size-28 rotate-12 rounded-[1.6rem] border-[12px] border-current opacity-10" />
      <span className="absolute inset-x-4 top-4 text-[0.62rem] font-bold uppercase opacity-75">
        {game.year} · {game.players[0]}–{game.players[1]} players
      </span>
      <span className="absolute inset-x-4 top-[32%] text-center text-4xl font-black tracking-[-0.07em] opacity-25 sm:text-5xl">
        {getInitials(game.title)}
      </span>
      <span className="absolute inset-x-4 bottom-4 text-balance text-xl font-black leading-[1.05] tracking-[-0.04em] sm:text-2xl">
        {game.title}
      </span>
    </div>
  );
}
