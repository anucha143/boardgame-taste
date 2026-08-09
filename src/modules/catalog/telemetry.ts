export function bucketCatalogResultCount(count: number | null | undefined) {
  if (count == null || !Number.isFinite(count) || count < 0) return "unknown";
  if (count === 0) return "0";
  if (count <= 12) return "1-12";
  if (count <= 24) return "13-24";
  if (count <= 48) return "25-48";
  return "49+";
}

export function bucketCatalogQueryLength(length: number) {
  if (!Number.isFinite(length) || length <= 0) return "0";
  if (length <= 3) return "1-3";
  if (length <= 10) return "4-10";
  if (length <= 25) return "11-25";
  if (length <= 50) return "26-50";
  return "51-100";
}

export function catalogSnapshotAgeSeconds(
  snapshotAt: string | null | undefined,
  now = Date.now(),
) {
  if (!snapshotAt) return undefined;
  const timestamp = Date.parse(snapshotAt);
  if (!Number.isFinite(timestamp)) return undefined;
  return Math.max(0, Math.floor((now - timestamp) / 1_000));
}
