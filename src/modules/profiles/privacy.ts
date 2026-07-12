import { getDemoGame } from "@/modules/demo/data";
import type {
  DemoPlay,
  DemoProfile,
  LibraryEntry,
} from "@/modules/demo/types";

export interface PublicGameSummary {
  bggId: number;
  title: string;
  year: number;
  pinned: boolean;
}

export interface PublicPlaySummary {
  id: string;
  gameId: number;
  gameTitle: string;
  playedOn: string;
}

export interface PublicProfileProjection {
  username: string;
  displayName: string;
  bio: string;
  visibility: "public" | "unlisted";
  area?: string;
  openToInvites: boolean;
  preferredPlayers: [number, number];
  preferredDuration: [number, number];
  favoriteMechanics: string[];
  favoriteCategories: string[];
  games: PublicGameSummary[];
  recentPlays: PublicPlaySummary[];
}

/**
 * Builds a strict allowlist for public rendering. Personal ratings, notes,
 * results, participant names and hidden fields are intentionally impossible
 * to represent in the return type.
 */
export function projectPublicProfile(
  profile: DemoProfile,
  library: LibraryEntry[],
  plays: DemoPlay[],
): PublicProfileProjection | null {
  if (profile.visibility === "private") return null;

  const games = library
    .filter(
      (entry) =>
        entry.pinned ||
        entry.statuses.includes("favorite") ||
        entry.statuses.includes("wantToPlay"),
    )
    .map((entry) => {
      const game = getDemoGame(entry.gameId);
      return game
        ? {
            bggId: game.bggId,
            title: game.title,
            year: game.year,
            pinned: Boolean(entry.pinned),
          }
        : null;
    })
    .filter((game): game is PublicGameSummary => game !== null)
    .sort((a, b) => Number(b.pinned) - Number(a.pinned))
    .slice(0, 12);

  const recentPlays = profile.showRecentPlays
    ? plays
        .map((play) => {
          const game = getDemoGame(play.gameId);
          return game
            ? {
                id: play.id,
                gameId: play.gameId,
                gameTitle: game.title,
                playedOn: play.playedOn,
              }
            : null;
        })
        .filter((play): play is PublicPlaySummary => play !== null)
        .slice(0, 6)
    : [];

  return {
    username: profile.username,
    displayName: profile.displayName,
    bio: profile.bio,
    visibility: profile.visibility,
    ...(profile.showArea && profile.area ? { area: profile.area } : {}),
    openToInvites: profile.openToInvites,
    preferredPlayers: profile.preferredPlayers,
    preferredDuration: profile.preferredDuration,
    favoriteMechanics: [...profile.favoriteMechanics],
    favoriteCategories: [...profile.favoriteCategories],
    games,
    recentPlays,
  };
}
