const PLACEHOLDER_CUTOFF_MS = Date.UTC(1971, 0, 1);

/** Indexed-only rows use the Unix epoch until real BGG details are cached. */
export function isCatalogPlaceholderFetchedAt(value: string | Date) {
  const timestamp = value instanceof Date ? value.getTime() : Date.parse(value);
  return !Number.isFinite(timestamp) || timestamp < PLACEHOLDER_CUTOFF_MS;
}
