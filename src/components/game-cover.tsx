import Image from "next/image";

import { cn, getInitials } from "@/lib/utils";
interface CoverGame {
  title: string;
  year?: number | null;
  imageUrl?: string | null;
  thumbnailUrl?: string | null;
  players?: readonly [number, number];
  cover?: {
    background: string;
    foreground: string;
  };
}

export function GameCover({
  game,
  className,
  priorityTitle = false,
  preferThumbnail = false,
  unoptimized = false,
}: {
  game: CoverGame;
  className?: string;
  priorityTitle?: boolean;
  preferThumbnail?: boolean;
  unoptimized?: boolean;
}) {
  const source = preferThumbnail
    ? (game.thumbnailUrl ?? game.imageUrl)
    : (game.imageUrl ?? game.thumbnailUrl);
  return (
    <div
      className={cn(
        "relative isolate aspect-[4/5] overflow-hidden rounded-[1.1rem] border border-black/10 shadow-sm",
        className,
      )}
      style={{
        backgroundColor: game.cover?.background ?? "#315b49",
        color: game.cover?.foreground ?? "#f4d6a0",
      }}
      role="img"
      aria-label={priorityTitle ? game.title : undefined}
      aria-hidden={priorityTitle ? undefined : true}
    >
      {source ? (
        <>
          <Image
            src={source}
            alt=""
            fill
            sizes="(min-width: 1024px) 22rem, (min-width: 640px) 33vw, 50vw"
            className="scale-110 object-cover opacity-30 blur-xl"
            unoptimized={unoptimized}
          />
          <span className="absolute inset-0 bg-black/12" aria-hidden="true" />
          <Image
            src={source}
            alt=""
            fill
            sizes="(min-width: 1024px) 22rem, (min-width: 640px) 33vw, 50vw"
            className="object-contain p-1.5 drop-shadow-xl"
            priority={priorityTitle}
            unoptimized={unoptimized}
          />
        </>
      ) : (
        <>
          <span className="absolute -top-7 -right-7 size-24 rounded-full border-[14px] border-current opacity-15" />
          <span className="absolute -bottom-8 -left-8 size-28 rotate-12 rounded-[1.6rem] border-[12px] border-current opacity-10" />
          <span className="absolute inset-x-4 top-4 truncate text-[0.58rem] font-bold uppercase sm:text-[0.62rem]">
            {game.year ?? "BGG"}
            {game.players
              ? ` · ${game.players[0]}–${game.players[1]} players`
              : ""}
          </span>
          <span className="absolute inset-x-4 top-[32%] text-center text-4xl font-black tracking-[-0.07em] opacity-70 sm:text-5xl">
            {getInitials(game.title)}
          </span>
          <span className="absolute inset-x-4 bottom-4 line-clamp-3 text-lg leading-[1.05] font-black tracking-[-0.04em] text-balance sm:text-2xl">
            {game.title}
          </span>
        </>
      )}
    </div>
  );
}
