import type {
  DemoGame,
  DemoPlay,
  DemoProfile,
  LibraryEntry,
  Recommendation,
} from "./types";

export const DEMO_GAMES: DemoGame[] = [
  {
    bggId: 230802,
    slug: "azul",
    title: "Azul",
    year: 2017,
    type: "boardgame",
    players: [2, 4],
    playtime: [30, 45],
    complexity: 1.76,
    bggRating: 7.7,
    description:
      "Draft colorful tiles and arrange them carefully to create a beautiful palace wall while avoiding costly leftovers.",
    categories: ["Abstract Strategy", "Puzzle"],
    mechanics: ["Open Drafting", "Pattern Building", "Tile Placement"],
    cover: {
      background: "#155e75",
      foreground: "#fef3c7",
      motif: "tiles",
    },
  },
  {
    bggId: 266192,
    slug: "wingspan",
    title: "Wingspan",
    year: 2019,
    type: "boardgame",
    players: [1, 5],
    playtime: [40, 70],
    complexity: 2.47,
    bggRating: 8.0,
    description:
      "Build a thriving wildlife preserve by attracting birds whose abilities create satisfying combinations across your habitats.",
    categories: ["Animals", "Card Game"],
    mechanics: ["Engine Building", "Card Drafting", "Set Collection"],
    cover: {
      background: "#d8e2d6",
      foreground: "#293d35",
      motif: "birds",
    },
  },
  {
    bggId: 295947,
    slug: "cascadia",
    title: "Cascadia",
    year: 2021,
    type: "boardgame",
    players: [1, 4],
    playtime: [30, 45],
    complexity: 1.84,
    bggRating: 7.9,
    description:
      "Create a connected Pacific Northwest habitat and place wildlife so each species can flourish in its preferred pattern.",
    categories: ["Animals", "Environmental"],
    mechanics: ["Drafting", "Pattern Building", "Tile Placement"],
    cover: {
      background: "#315b49",
      foreground: "#f4d6a0",
      motif: "forest",
    },
  },
  {
    bggId: 324856,
    slug: "the-crew-mission-deep-sea",
    title: "The Crew: Mission Deep Sea",
    year: 2021,
    type: "boardgame",
    players: [2, 5],
    playtime: [20, 20],
    complexity: 2.04,
    bggRating: 8.1,
    description:
      "Work together through a series of compact trick-taking missions where communication is limited and every card matters.",
    categories: ["Card Game", "Exploration"],
    mechanics: ["Cooperative Game", "Trick-taking", "Communication Limits"],
    cover: {
      background: "#123047",
      foreground: "#dff4ff",
      motif: "waves",
    },
  },
  {
    bggId: 163412,
    slug: "patchwork",
    title: "Patchwork",
    year: 2014,
    type: "boardgame",
    players: [2, 2],
    playtime: [15, 30],
    complexity: 1.61,
    bggRating: 7.6,
    description:
      "Choose oddly shaped fabric pieces, manage your buttons, and stitch the most complete quilt before time runs out.",
    categories: ["Abstract Strategy", "Puzzle"],
    mechanics: ["Grid Coverage", "Time Track", "Tile Placement"],
    cover: {
      background: "#b84f3b",
      foreground: "#fff3d6",
      motif: "stitches",
    },
  },
  {
    bggId: 366013,
    slug: "heat-pedal-to-the-metal",
    title: "Heat: Pedal to the Metal",
    year: 2022,
    type: "boardgame",
    players: [1, 6],
    playtime: [30, 60],
    complexity: 2.19,
    bggRating: 8.1,
    description:
      "Manage speed, corners, and engine heat in a tense hand-management race inspired by the golden age of motorsport.",
    categories: ["Racing", "Sports"],
    mechanics: ["Hand Management", "Deck Construction", "Race"],
    cover: {
      background: "#9c3428",
      foreground: "#fbe9c6",
      motif: "speed",
    },
  },
];

export const INITIAL_LIBRARY: LibraryEntry[] = [
  {
    gameId: 230802,
    statuses: ["favorite", "owned", "played"],
    personalRating: 9,
    pinned: true,
    addedAt: "2026-06-02T10:00:00.000Z",
  },
  {
    gameId: 295947,
    statuses: ["favorite", "played"],
    personalRating: 8.5,
    pinned: true,
    addedAt: "2026-06-10T10:00:00.000Z",
  },
  {
    gameId: 324856,
    statuses: ["wantToPlay"],
    addedAt: "2026-07-01T10:00:00.000Z",
  },
];

export const INITIAL_PLAYS: DemoPlay[] = [
  {
    id: "play-cascadia-1",
    gameId: 295947,
    playedOn: "2026-07-08",
    durationMinutes: 42,
    playerCount: 3,
    result: "Completed a mountain corridor",
  },
  {
    id: "play-azul-1",
    gameId: 230802,
    playedOn: "2026-06-29",
    durationMinutes: 38,
    playerCount: 2,
  },
  {
    id: "play-cascadia-2",
    gameId: 295947,
    playedOn: "2026-06-18",
    durationMinutes: 45,
    playerCount: 4,
  },
];

export const INITIAL_PROFILE: DemoProfile = {
  displayName: "Anya",
  username: "anya-plays",
  bio: "ชอบเกมวางแผนที่สอนง่าย เล่นสบาย และมีเรื่องให้คุยกันหลังจบเกม",
  area: "Bangkok, Thailand",
  experience: "intermediate",
  openToInvites: true,
  visibility: "public",
  showArea: true,
  showRecentPlays: true,
  preferredPlayers: [2, 4],
  preferredDuration: [30, 60],
  preferredComplexity: [1.5, 2.8],
  favoriteMechanics: ["Tile Placement", "Cooperative Game", "Open Drafting"],
  favoriteCategories: ["Puzzle", "Animals"],
};

export const DEMO_RECOMMENDATIONS: Recommendation[] = [
  {
    gameId: 266192,
    score: 86,
    reasons: [
      { type: "category", value: "Animals" },
      { type: "players", value: "2–4" },
      { type: "complexity", value: "medium" },
    ],
  },
  {
    gameId: 163412,
    score: 81,
    reasons: [
      { type: "mechanic", value: "Tile Placement" },
      { type: "duration", value: "30 min" },
      { type: "players", value: "2" },
    ],
  },
  {
    gameId: 366013,
    score: 74,
    reasons: [
      { type: "duration", value: "30–60 min" },
      { type: "complexity", value: "medium" },
    ],
  },
];

export function getDemoGame(bggId: number): DemoGame | undefined {
  return DEMO_GAMES.find((game) => game.bggId === bggId);
}
