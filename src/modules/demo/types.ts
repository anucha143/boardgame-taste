export type GameStatus =
  | "favorite"
  | "wantToPlay"
  | "played"
  | "owned"
  | "wantToBuy"
  | "learning"
  | "disliked";

export interface DemoGame {
  bggId: number;
  slug: string;
  title: string;
  year: number;
  imageUrl?: string;
  thumbnailUrl?: string;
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
  pinPosition?: number;
  addedAt: string;
  updatedAt: string;
}

export interface DemoPlay {
  id: string;
  gameId: number;
  playedOn: string;
  durationMinutes?: number;
  playerCount?: number;
  location?: string;
  result?: string;
  note?: string;
  participants?: DemoParticipant[];
}

export interface DemoParticipant {
  id: string;
  name: string;
  memberUsername?: string;
  result?: string;
  isWinner?: boolean;
}

export interface ContactLink {
  label: string;
  url: string;
}

export type ProfilePlayStyle =
  | "casual"
  | "competitive"
  | "cooperative"
  | "strategic"
  | "social"
  | "solo"
  | "thematic"
  | "party";

export interface DemoProfile {
  displayName: string;
  username: string;
  bio: string;
  area: string;
  timeZone: string;
  experience: "unspecified" | "beginner" | "intermediate" | "experienced";
  playStyle: "unspecified" | "casual" | "competitive" | "cooperative" | "mixed";
  playStyles?: ProfilePlayStyle[];
  openToInvites: boolean;
  visibility: "public" | "unlisted" | "private";
  showArea: boolean;
  showInterests: boolean;
  showPlayStyles?: boolean;
  showLibrary: boolean;
  showRecentPlays: boolean;
  showContactLinks: boolean;
  contactLinks: ContactLink[];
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
