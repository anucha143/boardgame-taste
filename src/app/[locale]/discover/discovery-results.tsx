"use client";

import Link from "next/link";
import type { ReactNode } from "react";

import { GameCard } from "@/components/game-card";
import { GameCover } from "@/components/game-cover";
import { StatusButton } from "@/components/status-button";
import { formatNumber } from "@/i18n/format";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import type { CatalogDiscoveryItem } from "@/modules/catalog/discovery-contract";
import type { CatalogDiscoveryLayout } from "@/modules/catalog/discovery-url-state";

export function DiscoveryResults({
  items,
  layout,
  locale,
}: {
  items: CatalogDiscoveryItem[];
  layout: CatalogDiscoveryLayout;
  locale: Locale;
}) {
  if (layout === "cards") {
    return (
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {items.map((item) => (
          <GameCard
            key={item.bggId}
            locale={locale}
            game={toCardGame(item)}
            layout="grid"
          />
        ))}
      </div>
    );
  }

  if (layout === "table") {
    return (
      <>
        <div className="grid gap-3 md:hidden">
          {items.map((item) => (
            <GameCard
              key={item.bggId}
              locale={locale}
              game={toCardGame(item)}
              layout="list"
            />
          ))}
        </div>
        <DiscoveryTable items={items} locale={locale} />
      </>
    );
  }

  return (
    <div className="grid gap-3">
      {items.map((item) => (
        <GameCard
          key={item.bggId}
          locale={locale}
          game={toCardGame(item)}
          layout="list"
        />
      ))}
    </div>
  );
}

function DiscoveryTable({
  items,
  locale,
}: {
  items: CatalogDiscoveryItem[];
  locale: Locale;
}) {
  const m = getMessages(locale);
  return (
    <div className="border-line bg-surface hidden overflow-x-auto rounded-2xl border shadow-xs md:block">
      <table className="w-full min-w-[58rem] border-collapse text-left text-sm">
        <caption className="sr-only">{m.search.layoutTable}</caption>
        <thead className="bg-surface-strong text-muted text-xs tracking-wide uppercase">
          <tr>
            <TableHeading>{m.search.tableGame}</TableHeading>
            <TableHeading>{m.search.tableRank}</TableHeading>
            <TableHeading>{m.search.tableYear}</TableHeading>
            <TableHeading>{m.search.tableRating}</TableHeading>
            <TableHeading>{m.search.tablePlayers}</TableHeading>
            <TableHeading>{m.search.tableTime}</TableHeading>
            <TableHeading>{m.search.tableComplexity}</TableHeading>
            <TableHeading className="text-right">
              {m.search.tableAction}
            </TableHeading>
          </tr>
        </thead>
        <tbody className="divide-line divide-y">
          {items.map((item) => {
            const game = toCardGame(item);
            const detailsHref = localizedPath(locale, `/games/${item.bggId}`);
            return (
              <tr key={item.bggId} className="hover:bg-brand-soft/35">
                <td className="px-4 py-3">
                  <div className="flex min-w-[18rem] items-center gap-3">
                    <Link
                      href={detailsHref}
                      prefetch={
                        item.detailAvailable === false ? false : undefined
                      }
                      className="focus-visible:outline-brand shrink-0 rounded-lg focus-visible:outline-3 focus-visible:outline-offset-2"
                      aria-label={`${m.common.actions.view} ${item.primaryName}`}
                    >
                      <GameCover game={game} className="h-16 w-12 rounded-lg" />
                    </Link>
                    <div className="min-w-0">
                      <Link
                        href={detailsHref}
                        prefetch={
                          item.detailAvailable === false ? false : undefined
                        }
                        className="hover:text-brand focus-visible:outline-brand font-black focus-visible:rounded focus-visible:outline-3"
                      >
                        {item.primaryName}
                      </Link>
                      {item.detailAvailable === false && (
                        <span className="bg-warning-soft text-warning-ink mt-1 block w-fit rounded-full px-2 py-0.5 text-[0.65rem] font-black tracking-wide uppercase">
                          {m.search.detailsLoading}
                        </span>
                      )}
                    </div>
                  </div>
                </td>
                <TableCell>
                  {item.gameRank === null
                    ? "—"
                    : `#${formatNumber(item.gameRank, locale)}`}
                </TableCell>
                <TableCell>{item.yearPublished ?? "—"}</TableCell>
                <TableCell>
                  {item.averageRating === null
                    ? "—"
                    : formatNumber(item.averageRating, locale, {
                        maximumFractionDigits: 1,
                      })}
                </TableCell>
                <TableCell>
                  {item.minPlayers !== null && item.maxPlayers !== null
                    ? `${item.minPlayers}–${item.maxPlayers}`
                    : "—"}
                </TableCell>
                <TableCell>
                  {item.minPlaytimeMinutes !== null &&
                  item.maxPlaytimeMinutes !== null &&
                  item.maxPlaytimeMinutes > 0
                    ? `${item.minPlaytimeMinutes}–${item.maxPlaytimeMinutes} min`
                    : "—"}
                </TableCell>
                <TableCell>
                  {item.complexityWeight === null || item.complexityWeight <= 0
                    ? "—"
                    : formatNumber(item.complexityWeight, locale, {
                        maximumFractionDigits: 2,
                      })}
                </TableCell>
                <td className="px-4 py-3 text-right">
                  <StatusButton locale={locale} gameId={item.bggId} compact />
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function TableHeading({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <th scope="col" className={`px-4 py-3 font-black ${className}`}>
      {children}
    </th>
  );
}

function TableCell({ children }: { children: ReactNode }) {
  return <td className="text-muted px-4 py-3 font-semibold">{children}</td>;
}

function toCardGame(item: CatalogDiscoveryItem) {
  return {
    bggId: item.bggId,
    title: item.primaryName,
    year: item.yearPublished,
    imageUrl: item.imageUrl,
    thumbnailUrl: item.thumbnailUrl,
    ...(item.minPlayers !== null && item.maxPlayers !== null
      ? { players: [item.minPlayers, item.maxPlayers] as const }
      : {}),
    ...(item.minPlaytimeMinutes !== null &&
    item.maxPlaytimeMinutes !== null &&
    item.maxPlaytimeMinutes > 0
      ? {
          playtime: [item.minPlaytimeMinutes, item.maxPlaytimeMinutes] as const,
        }
      : {}),
    bggRating: item.averageRating ?? item.bggRating,
    complexity: item.complexityWeight,
    categories: item.categories.map((category) => category.name),
    mechanics: item.mechanics.map((mechanic) => mechanic.name),
    detailAvailable: item.detailAvailable,
  };
}
