import type {
  DemoGame,
  DemoPlay,
  DemoProfile,
  LibraryEntry,
  Recommendation,
} from "./types";
import { rankRecommendations } from "@/modules/recommendations/scoring";

export const DEMO_GAMES: DemoGame[] = [
  {
    bggId: 230802,
    slug: "azul",
    title: "Azul",
    year: 2017,
    imageUrl:
      "https://cf.geekdo-images.com/aPSHJO0d0XOpQR5X-wJonw__original/img/AkbtYVc6xXJF3c9EUrakklcclKw=/0x0/filters:format(png)/pic6973671.png",
    thumbnailUrl:
      "https://cf.geekdo-images.com/aPSHJO0d0XOpQR5X-wJonw__small/img/ccsXKrdGJw-YSClWwzVUwk5Nh9Y=/fit-in/200x150/filters:strip_icc()/pic6973671.png",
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
    imageUrl:
      "https://cf.geekdo-images.com/yLZJCVLlIx4c7eJEWUNJ7w__original/img/cI782Zis9cT66j2MjSHKJGnFPNw=/0x0/filters:format(jpeg)/pic4458123.jpg",
    thumbnailUrl:
      "https://cf.geekdo-images.com/yLZJCVLlIx4c7eJEWUNJ7w__small/img/VNToqgS2-pOGU6MuvIkMPKn_y-s=/fit-in/200x150/filters:strip_icc()/pic4458123.jpg",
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
    imageUrl:
      "https://cf.geekdo-images.com/MjeJZfulbsM1DSV3DrGJYA__original/img/B374C04Eip7fmQBGJzgiOTp-jyQ=/0x0/filters:format(jpeg)/pic5100691.jpg",
    thumbnailUrl:
      "https://cf.geekdo-images.com/MjeJZfulbsM1DSV3DrGJYA__small/img/tVSFjSxYEcw7sKj3unIIQV8kxoc=/fit-in/200x150/filters:strip_icc()/pic5100691.jpg",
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
    imageUrl:
      "https://cf.geekdo-images.com/xNSaIHCKr_cc7Q2rQSSJPQ__original/img/HJJdVosBV35kj8pQ6wmQMiJRhVA=/0x0/filters:format(jpeg)/pic9273518.jpg",
    thumbnailUrl:
      "https://cf.geekdo-images.com/xNSaIHCKr_cc7Q2rQSSJPQ__small/img/9Kf3YKiVIJxd_EbqJEJFdlGfj7I=/fit-in/200x150/filters:strip_icc()/pic9273518.jpg",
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
    pinPosition: 1,
    addedAt: "2026-06-02T10:00:00.000Z",
    updatedAt: "2026-07-10T08:00:00.000Z",
  },
  {
    gameId: 295947,
    statuses: ["favorite", "played"],
    personalRating: 8.5,
    pinned: true,
    pinPosition: 2,
    addedAt: "2026-06-10T10:00:00.000Z",
    updatedAt: "2026-07-08T08:00:00.000Z",
  },
  {
    gameId: 324856,
    statuses: ["wantToPlay"],
    addedAt: "2026-07-01T10:00:00.000Z",
    updatedAt: "2026-07-01T10:00:00.000Z",
  },
];

export const INITIAL_PLAYS: DemoPlay[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    gameId: 295947,
    playedOn: "2026-07-08",
    durationMinutes: 42,
    playerCount: 3,
    result: "Completed a mountain corridor",
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    gameId: 230802,
    playedOn: "2026-06-29",
    durationMinutes: 38,
    playerCount: 2,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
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
  timeZone: "Asia/Bangkok",
  experience: "intermediate",
  playStyle: "mixed",
  playStyles: ["casual", "cooperative", "strategic"],
  openToInvites: true,
  visibility: "public",
  showArea: true,
  showInterests: true,
  showPlayStyles: true,
  showLibrary: true,
  showRecentPlays: true,
  showContactLinks: false,
  contactLinks: [],
  preferredPlayers: [2, 4],
  preferredDuration: [30, 60],
  preferredComplexity: [1.5, 2.8],
  favoriteMechanics: ["Tile Placement", "Cooperative Game", "Open Drafting"],
  favoriteCategories: ["Puzzle", "Animals"],
};

export const DEMO_RECOMMENDATIONS: Recommendation[] = rankRecommendations(
  DEMO_GAMES.map((game) => ({
    id: game.bggId,
    players: game.players,
    playtime: game.playtime,
    complexity: game.complexity,
    mechanics: game.mechanics,
    categories: game.categories,
  })),
  {
    preferredPlayers: INITIAL_PROFILE.preferredPlayers,
    preferredDuration: INITIAL_PROFILE.preferredDuration,
    preferredComplexity: INITIAL_PROFILE.preferredComplexity,
    favoriteMechanics: INITIAL_PROFILE.favoriteMechanics,
    favoriteCategories: INITIAL_PROFILE.favoriteCategories,
    excludedGameIds: new Set(INITIAL_LIBRARY.map((entry) => entry.gameId)),
    playedGameIds: new Set(INITIAL_PLAYS.map((play) => play.gameId)),
  },
  3,
).map((item) => ({
  gameId: item.gameId,
  score: item.score,
  reasons: item.reasons,
}));

export function getDemoGame(bggId: number): DemoGame | undefined {
  return DEMO_GAMES.find((game) => game.bggId === bggId);
}
