export type GameStatus = "favorite" | "wantToPlay" | "played" | "owned";

export interface DemoGame {
  bggId: number;
  slug: string;
  title: string;
  year: number;
  type: "boardgame" | "boardgameexpansion";
  players: [number, number];
  playtime: [number, number];
  complexity: number;
  bggRating: number;
  description: string;
  categories: string[];
  mechanics: string[];
  cover: {
    background: string;
    foreground: string;
    motif: "tiles" | "birds" | "forest" | "waves" | "stitches" | "speed";
  };
}

export interface LibraryEntry {
  gameId: number;
  statuses: GameStatus[];
  personalRating?: number;
  note?: string;
  pinned?: boolean;
  addedAt: string;
}

export interface DemoPlay {
  id: string;
  gameId: number;
  playedOn: string;
  durationMinutes?: number;
  playerCount?: number;
  result?: string;
  note?: string;
}

export interface DemoProfile {
  displayName: string;
  username: string;
  bio: string;
  area: string;
  experience: "beginner" | "intermediate" | "experienced";
  openToInvites: boolean;
  visibility: "public" | "unlisted" | "private";
  showArea: boolean;
  showRecentPlays: boolean;
  preferredPlayers: [number, number];
  preferredDuration: [number, number];
  preferredComplexity: [number, number];
  favoriteMechanics: string[];
  favoriteCategories: string[];
}

export interface Recommendation {
  gameId: number;
  score: number;
  reasons: Array<
    | { type: "mechanic"; value: string }
    | { type: "category"; value: string }
    | { type: "players"; value: string }
    | { type: "duration"; value: string }
    | { type: "complexity"; value: string }
  >;
}
