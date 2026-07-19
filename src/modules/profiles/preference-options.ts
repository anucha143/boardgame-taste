import { DEMO_GAMES } from "@/modules/demo/data";

export const PREFERENCE_MECHANICS = [
  ...new Set(DEMO_GAMES.flatMap((game) => game.mechanics)),
].sort();

export const PREFERENCE_CATEGORIES = [
  ...new Set(DEMO_GAMES.flatMap((game) => game.categories)),
].sort();
