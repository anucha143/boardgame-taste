import { Database, TriangleAlert } from "lucide-react";

import { getMessages, type Locale } from "@/i18n";
import { formatDate } from "@/i18n/format";

export function CatalogFreshness({
  cache,
  fetchedAt,
  locale,
}: {
  cache: "miss" | "fresh" | "stale";
  fetchedAt: string;
  locale: Locale;
}) {
  const m = getMessages(locale);
  const formattedDate = formatDate(fetchedAt, locale, {
    hour: "numeric",
    minute: "2-digit",
  });
  const stale = cache === "stale";
  const Icon = stale ? TriangleAlert : Database;
  const updatedLabel = (
    stale ? m.search.cachedUpdated : m.common.labels.updatedAt
  ).replace("{date}", formattedDate);

  return (
    <div
      role={stale ? "status" : undefined}
      className={
        stale
          ? "border-warning-strong/30 bg-warning-soft text-warning-ink flex gap-3 rounded-2xl border px-4 py-3"
          : "text-muted flex items-center gap-2 text-sm font-semibold"
      }
    >
      <Icon aria-hidden="true" className="mt-0.5 size-4 shrink-0" />
      <div className="min-w-0">
        {stale && <p className="font-bold">{m.common.states.stale}</p>}
        <p className={stale ? "mt-0.5 text-sm" : undefined}>{updatedLabel}</p>
      </div>
    </div>
  );
}
