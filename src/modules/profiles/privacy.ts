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
  /** Favorite games the profile owner has chosen to share. */
  games: PublicGameSummary[];
  /** Games marked as owned. Kept separate from favorites, plays, and pins. */
  ownedGames: PublicGameSummary[];
  /** Whether the owned collection is included in the public projection. */
  ownedCollectionVisible?: boolean;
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

  const visibleLibrary = profile.showLibrary ? library : [];
  const toPublicGame = (entry: LibraryEntry): PublicGameSummary | null => {
    const game = getDemoGame(entry.gameId);
    return game
      ? {
          bggId: game.bggId,
          title: game.title,
          year: game.year,
          thumbnailUrl: game.thumbnailUrl ?? game.imageUrl,
          pinned: Boolean(entry.pinned),
        }
      : null;
  };

  const games = visibleLibrary
    .filter((entry) => entry.statuses.includes("favorite"))
    .map((entry): PublicGameSummary | null => {
      return toPublicGame(entry);
    })
    .filter((game): game is PublicGameSummary => game !== null)
    .sort((left, right) => {
      const leftEntry = library.find((entry) => entry.gameId === left.bggId);
      const rightEntry = library.find((entry) => entry.gameId === right.bggId);
      const pinDifference =
        Number(Boolean(rightEntry?.pinned)) -
        Number(Boolean(leftEntry?.pinned));
      if (pinDifference !== 0) return pinDifference;
      if (leftEntry?.pinned && rightEntry?.pinned) {
        const positionDifference =
          (leftEntry.pinPosition ?? 99) - (rightEntry.pinPosition ?? 99);
        if (positionDifference !== 0) return positionDifference;
      }
      return left.title.localeCompare(right.title);
    })
    .slice(0, 6);

  const ownedGames = visibleLibrary
    .filter((entry) => entry.statuses.includes("owned"))
    .map(toPublicGame)
    .filter((game): game is PublicGameSummary => game !== null)
    .sort((left, right) => left.title.localeCompare(right.title));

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
    ownedGames,
    ownedCollectionVisible: profile.showLibrary,
    recentPlays,
  };
}
