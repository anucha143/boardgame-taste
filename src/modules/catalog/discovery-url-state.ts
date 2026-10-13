import type {
  CatalogDiscoveryComplexity,
  CatalogDiscoveryGameType,
  CatalogDiscoverySort,
} from "./discovery-contract";

export const CATALOG_DISCOVERY_PAGE_SIZE = 24;
export const MAX_RESTORABLE_DISCOVERY_PAGES = 20;

export const CatalogDiscoveryLayoutValues = ["cards", "list", "table"] as const;

export type CatalogDiscoveryLayout =
  (typeof CatalogDiscoveryLayoutValues)[number];

export interface CatalogDiscoveryUrlState {
  q: string;
  sort: CatalogDiscoverySort;
  players: number | null;
  maxMinutes: number | null;
  complexity: CatalogDiscoveryComplexity | null;
  type: CatalogDiscoveryGameType | null;
  category: string | null;
  mechanic: string | null;
  layout: CatalogDiscoveryLayout;
  page: number;
}

export const DEFAULT_CATALOG_DISCOVERY_URL_STATE: CatalogDiscoveryUrlState = {
  q: "",
  sort: "rank",
  players: null,
  maxMinutes: null,
  complexity: null,
  type: null,
  category: null,
  mechanic: null,
  layout: "list",
  page: 1,
};

type SearchParamsReader = Pick<URLSearchParams, "get">;

const SORTS = new Set<CatalogDiscoverySort>([
  "relevance",
  "rank",
  "rating",
  "rating-ranked",
  "name",
  "year",
  "complexity",
]);
const COMPLEXITIES = new Set<CatalogDiscoveryComplexity>([
  "light",
  "easy",
  "medium",
  "heavy",
  "very-heavy",
]);
const GAME_TYPES = new Set<CatalogDiscoveryGameType>([
  "boardgame",
  "boardgameexpansion",
]);
const LAYOUTS = new Set<CatalogDiscoveryLayout>(CatalogDiscoveryLayoutValues);

export function parseCatalogDiscoveryUrlState(
  params: SearchParamsReader,
): CatalogDiscoveryUrlState {
  return {
    q: boundedText(params.get("q"), 100) ?? "",
    sort:
      (boundedText(params.get("q"), 100)?.length ?? 0) >= 2
        ? (enumValue(params.get("sort"), SORTS) ?? "relevance")
        : enumValue(params.get("sort"), SORTS) === "relevance"
          ? "rank"
          : (enumValue(params.get("sort"), SORTS) ?? "rank"),
    players: boundedInteger(params.get("players"), 1, 20),
    maxMinutes: boundedInteger(params.get("maxMinutes"), 1, 1440),
    complexity: enumValue(params.get("complexity"), COMPLEXITIES),
    type: enumValue(params.get("type"), GAME_TYPES),
    category: boundedText(params.get("category"), 300),
    mechanic: boundedText(params.get("mechanic"), 300),
    layout: enumValue(params.get("layout"), LAYOUTS) ?? "list",
    page:
      boundedInteger(params.get("page"), 1, MAX_RESTORABLE_DISCOVERY_PAGES) ??
      1,
  };
}

export function toCatalogDiscoveryUrlSearchParams(
  state: CatalogDiscoveryUrlState,
): URLSearchParams {
  const params = new URLSearchParams();
  appendText(params, "q", state.q);
  params.set("sort", state.sort);
  if (state.players !== null) params.set("players", String(state.players));
  if (state.maxMinutes !== null) {
    params.set("maxMinutes", String(state.maxMinutes));
  }
  if (state.complexity) params.set("complexity", state.complexity);
  if (state.type) params.set("type", state.type);
  appendText(params, "category", state.category);
  appendText(params, "mechanic", state.mechanic);
  params.set("layout", state.layout);
  if (state.page > 1) params.set("page", String(state.page));
  return params;
}

export function toCatalogDiscoveryRequestSearchParams(
  state: CatalogDiscoveryUrlState,
  cursor?: string,
): URLSearchParams {
  const params = new URLSearchParams();
  if (state.q.trim().length >= 2) params.set("q", state.q.trim());
  params.set("sort", state.sort);
  params.set("limit", String(CATALOG_DISCOVERY_PAGE_SIZE));
  if (cursor) params.set("cursor", cursor);
  if (state.players !== null) params.set("players", String(state.players));
  if (state.maxMinutes !== null) {
    params.set("maxMinutes", String(state.maxMinutes));
  }
  if (state.complexity) params.set("complexity", state.complexity);
  if (state.type) params.set("type", state.type);
  appendText(params, "category", state.category);
  appendText(params, "mechanic", state.mechanic);
  return params;
}

function boundedText(value: string | null, maxLength: number) {
  const normalized = value?.trim();
  return normalized && normalized.length <= maxLength ? normalized : null;
}

function boundedInteger(value: string | null, min: number, max: number) {
  if (!value || !/^\d+$/.test(value)) return null;
  const parsed = Number(value);
  return Number.isSafeInteger(parsed) && parsed >= min && parsed <= max
    ? parsed
    : null;
}

function enumValue<T extends string>(value: string | null, values: Set<T>) {
  return value && values.has(value as T) ? (value as T) : null;
}

function appendText(
  params: URLSearchParams,
  name: string,
  value: string | null,
) {
  const normalized = value?.trim();
  if (normalized) params.set(name, normalized);
}
