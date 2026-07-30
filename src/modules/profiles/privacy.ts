import { getDemoGame } from "@/modules/demo/data";
import type { DemoPlay, DemoProfile, LibraryEntry } from "@/modules/demo/types";

export interface PublicGameSummary {
  bggId: number;
  title: string;
  year: number | null;
  thumbnailUrl?: string | null;
  pinned: boolean;
}

export interface PublicPlaySummary {
  id: string;
  gameId: number;
  gameTitle: string;
  playedOn: string;
}

export interface PublicContactLink {
  label: string;
  url: string;
}

export interface PublicProfileStats {
  totalSessions: number;
  uniqueGames: number;
  totalDurationMinutes: number;
  durationRecordedSessions: number;
}

export interface PublicProfileProjection {
  username: string;
  displayName: string;
  avatarUrl?: string;
  bio: string;
  /**
   * Private projections are returned only when the database RPC has verified
   * that the current viewer owns the profile.
   */
  visibility: "public" | "unlisted" | "private";
  area?: string;
  openToInvites: boolean;
  playStyle?:
    "unspecified" | "casual" | "competitive" | "cooperative" | "mixed";
  preferredPlayers?: [number, number];
  preferredDuration?: [number, number];
  favoriteMechanics: string[];
  favoriteCategories: string[];
  contactLinks: PublicContactLink[];
  publicStats?: PublicProfileStats;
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

  const games = (profile.showLibrary ? library : [])
    .filter(
      (entry) =>
        entry.pinned ||
        entry.statuses.includes("favorite") ||
        entry.statuses.includes("wantToPlay"),
    )
    .map((entry): PublicGameSummary | null => {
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
  const durationRecordedPlays = plays.filter(
    (play) => play.durationMinutes !== undefined,
  );

  return {
    username: profile.username,
    displayName: profile.displayName,
    bio: profile.bio,
    visibility: profile.visibility,
    ...(profile.showArea && profile.area ? { area: profile.area } : {}),
    openToInvites: profile.openToInvites,
    ...(profile.showInterests && profile.playStyle !== "unspecified"
      ? { playStyle: profile.playStyle }
      : {}),
    ...(profile.showInterests
      ? {
          preferredPlayers: profile.preferredPlayers,
          preferredDuration: profile.preferredDuration,
        }
      : {}),
    favoriteMechanics: profile.showInterests
      ? [...profile.favoriteMechanics]
      : [],
    favoriteCategories: profile.showInterests
      ? [...profile.favoriteCategories]
      : [],
    contactLinks: profile.showContactLinks
      ? profile.contactLinks.map(({ label, url }) => ({ label, url }))
      : [],
    ...(profile.showRecentPlays
      ? {
          publicStats: {
            totalSessions: plays.length,
            uniqueGames: new Set(plays.map((play) => play.gameId)).size,
            totalDurationMinutes: durationRecordedPlays.reduce(
              (total, play) => total + (play.durationMinutes ?? 0),
              0,
            ),
            durationRecordedSessions: durationRecordedPlays.length,
          },
        }
      : {}),
    games,
    recentPlays,
  };
}
