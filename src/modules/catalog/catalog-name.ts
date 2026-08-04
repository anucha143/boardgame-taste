/**
 * Stable key used by the lightweight catalog index. Keep this deliberately
 * conservative: search normalization must be deterministic across imports,
 * database collations, and application runtimes.
 */
export function normalizeCatalogName(value: string): string {
  return value
    .normalize("NFKC")
    .trim()
    .toLocaleLowerCase("en-US")
    .replace(/\s+/gu, " ");
}
