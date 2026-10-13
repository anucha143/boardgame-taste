"use client";

import {
  Database,
  Grid2X2,
  List,
  Search,
  SlidersHorizontal,
  Sparkles,
  TableProperties,
  X,
} from "lucide-react";
import { usePathname, useSearchParams } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { CategoryBrowser } from "@/components/category-browser";
import { BggAttribution } from "@/components/bgg-attribution";
import { CatalogFreshness } from "@/components/catalog-freshness";
import { getMessages, type Locale } from "@/i18n";
import { catalogText } from "@/modules/catalog/catalog-text";
import { trackProductEvent } from "@/lib/product-events.client";
import type {
  CatalogDiscoveryItem,
  CatalogDiscoveryResult,
} from "@/modules/catalog/discovery-contract";
import {
  CatalogDiscoveryLayoutValues,
  MAX_RESTORABLE_DISCOVERY_PAGES,
  type CatalogDiscoveryLayout,
  type CatalogDiscoveryUrlState,
  parseCatalogDiscoveryUrlState,
  toCatalogDiscoveryRequestSearchParams,
  toCatalogDiscoveryUrlSearchParams,
} from "@/modules/catalog/discovery-url-state";
import { useDemoStore } from "@/modules/demo/store";

import { DiscoveryResults } from "./discovery-results";

type LoadState = "loading" | "success" | "error";
type LoadMoreState = "idle" | "loading" | "error";
type DiscoveryPageState = {
  fetchKey: string;
  items: CatalogDiscoveryItem[];
  result: CatalogDiscoveryResult | null;
  loadState: LoadState;
  isSlow: boolean;
};

const EMPTY_DISCOVERY_ITEMS: CatalogDiscoveryItem[] = [];
const CATALOG_LAYOUT_STORAGE_KEY = "meeplemate-catalog-layout";

export function DiscoverClient({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { authenticated } = useDemoStore();
  const authenticatedRef = useRef(authenticated);
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const urlState = useMemo(
    () => parseCatalogDiscoveryUrlState(searchParams),
    [searchParams],
  );
  const requestParams = useMemo(
    () => toCatalogDiscoveryRequestSearchParams(urlState),
    [urlState],
  );
  const requestKey = requestParams.toString();
  const [retryNonce, setRetryNonce] = useState(0);
  const fetchKey = discoveryFetchKey(requestKey, urlState.page, retryNonce);
  const [queryDraft, setQueryDraft] = useState({
    source: urlState.q,
    value: urlState.q,
  });
  const [pageState, setPageState] = useState<DiscoveryPageState>({
    fetchKey,
    items: [],
    result: null,
    loadState: "loading",
    isSlow: false,
  });
  const [loadMoreRequest, setLoadMoreRequest] = useState<{
    fetchKey: string;
    status: LoadMoreState;
  }>({ fetchKey, status: "idle" });
  const [snapshotNoticeKey, setSnapshotNoticeKey] = useState<string | null>(
    null,
  );
  const hydratedFetchKey = useRef<string | null>(null);

  useEffect(() => {
    authenticatedRef.current = authenticated;
  }, [authenticated]);

  if (queryDraft.source !== urlState.q) {
    setQueryDraft({ source: urlState.q, value: urlState.q });
  }

  const queryInput = queryDraft.value;
  const pageIsCurrent = pageState.fetchKey === fetchKey;
  const items = pageIsCurrent ? pageState.items : EMPTY_DISCOVERY_ITEMS;
  const result = pageIsCurrent ? pageState.result : null;
  const loadState = pageIsCurrent ? pageState.loadState : "loading";
  const isSlow = pageIsCurrent ? pageState.isSlow : false;
  const loadMoreState =
    loadMoreRequest.fetchKey === fetchKey ? loadMoreRequest.status : "idle";
  const snapshotRefreshed = snapshotNoticeKey === requestKey;

  const replaceUrlState = useCallback(
    (patch: Partial<CatalogDiscoveryUrlState>) => {
      const resetsPagination = Object.keys(patch).some(
        (key) => key !== "layout" && key !== "page",
      );
      const nextState = {
        ...urlState,
        ...patch,
        ...(resetsPagination && patch.page === undefined ? { page: 1 } : {}),
      };
      const nextParams = toCatalogDiscoveryUrlSearchParams(nextState);
      const queryString = nextParams.toString();
      const nextHref = queryString ? `${pathname}?${queryString}` : pathname;
      window.history.replaceState(null, "", nextHref);
    },
    [pathname, urlState],
  );

  useEffect(() => {
    if (searchParams.get("layout")) return;
    const savedLayout = window.localStorage.getItem(CATALOG_LAYOUT_STORAGE_KEY);
    if (
      !savedLayout ||
      !CatalogDiscoveryLayoutValues.includes(
        savedLayout as CatalogDiscoveryLayout,
      ) ||
      savedLayout === urlState.layout
    ) {
      return;
    }
    const applySavedLayout = () => {
      replaceUrlState({ layout: savedLayout as CatalogDiscoveryLayout });
    };
    if (document.readyState === "complete") {
      applySavedLayout();
      return;
    }
    window.addEventListener("load", applySavedLayout, { once: true });
    return () => window.removeEventListener("load", applySavedLayout);
  }, [replaceUrlState, searchParams, urlState.layout]);

  useEffect(() => {
    const normalized = queryInput.trim().slice(0, 100);
    if (normalized === urlState.q) return;
    const timer = window.setTimeout(() => {
      replaceUrlState({ q: normalized });
    }, 320);
    return () => window.clearTimeout(timer);
  }, [queryInput, replaceUrlState, urlState.q]);

  useEffect(() => {
    if (hydratedFetchKey.current === fetchKey) return;
    const controller = new AbortController();
    const slowTimer = window.setTimeout(() => {
      setPageState((current) => {
        if (current.fetchKey === fetchKey && current.loadState !== "loading") {
          return current;
        }
        return {
          fetchKey,
          items: [],
          result: null,
          loadState: "loading",
          isSlow: true,
        };
      });
    }, 1_500);

    void fetchDiscoveryPages(
      new URLSearchParams(requestKey),
      urlState.page,
      controller.signal,
    )
      .then((payload) => {
        hydratedFetchKey.current = fetchKey;
        setPageState({
          fetchKey,
          items: payload.items,
          result: payload,
          loadState: "success",
          isSlow: false,
        });
        if (authenticatedRef.current) {
          trackProductEvent("search_completed", {
            resultCount: payload.resultCount ?? payload.items.length,
            cache: "snapshot",
          });
        }
      })
      .catch((error: unknown) => {
        if (isAbortError(error)) return;
        if (
          error instanceof DiscoveryRequestError &&
          error.status === 400 &&
          urlState.page > 1
        ) {
          setSnapshotNoticeKey(requestKey);
          replaceUrlState({ page: 1 });
          return;
        }
        setPageState({
          fetchKey,
          items: [],
          result: null,
          loadState: "error",
          isSlow: false,
        });
      })
      .finally(() => {
        window.clearTimeout(slowTimer);
      });

    return () => {
      controller.abort();
      window.clearTimeout(slowTimer);
    };
  }, [fetchKey, replaceUrlState, requestKey, urlState.page]);

  const firstPageLimit = Number(requestParams.get("limit") ?? 24);
  const pendingFirstPageKey = items
    .slice(0, firstPageLimit)
    .filter((item) => !item.detailAvailable)
    .map((item) => item.bggId)
    .join(",");

  useEffect(() => {
    if (
      loadState !== "success" ||
      !pendingFirstPageKey ||
      result?.detailHydration?.status !== "scheduled"
    ) {
      return;
    }
    const controller = new AbortController();
    const delays = [2_500, 5_000, 9_000] as const;
    let timer: number | undefined;

    async function refreshHydratedCards(attempt: number) {
      try {
        const payload = await fetchDiscoveryPage(
          new URLSearchParams(requestKey),
          controller.signal,
        );
        const hydratedById = new Map(
          payload.items
            .filter((item) => item.detailAvailable)
            .map((item) => [item.bggId, item]),
        );
        if (hydratedById.size > 0) {
          setPageState((current) =>
            current.fetchKey === fetchKey
              ? {
                  ...current,
                  items: current.items.map(
                    (item) => hydratedById.get(item.bggId) ?? item,
                  ),
                }
              : current,
          );
        }
      } catch (error) {
        if (isAbortError(error)) return;
      }

      const delay = delays[attempt + 1];
      if (delay !== undefined) {
        timer = window.setTimeout(
          () => void refreshHydratedCards(attempt + 1),
          delay,
        );
      }
    }

    timer = window.setTimeout(() => void refreshHydratedCards(0), delays[0]);
    return () => {
      controller.abort();
      if (timer) window.clearTimeout(timer);
    };
  }, [fetchKey, loadState, pendingFirstPageKey, requestKey, result]);

  const categoryOptions = useMemo(
    () =>
      uniqueSorted([
        ...(urlState.category ? [urlState.category] : []),
        ...items.flatMap((item) =>
          item.categories.map((category) => category.name),
        ),
      ]),
    [items, urlState.category],
  );
  const mechanicOptions = useMemo(
    () =>
      uniqueSorted([
        ...(urlState.mechanic ? [urlState.mechanic] : []),
        ...items.flatMap((item) =>
          item.mechanics.map((mechanic) => mechanic.name),
        ),
      ]),
    [items, urlState.mechanic],
  );
  const featuredCategories = useMemo(
    () =>
      topValues(
        items.flatMap((item) =>
          item.categories.map((category) => category.name),
        ),
        12,
      ),
    [items],
  );

  const activeFilterCount = [
    urlState.players,
    urlState.maxMinutes,
    urlState.complexity,
    urlState.category,
    urlState.mechanic,
    urlState.type,
  ].filter((value) => value !== null).length;
  const isSearching = urlState.q.length >= 2;
  const queryPending =
    queryInput.trim() !== urlState.q &&
    (queryInput.trim().length === 0 || queryInput.trim().length >= 2);
  const partialCoverage = result?.coverage === "hydrated-subset";
  const countMessage =
    result?.resultCount === null || result?.resultCount === undefined
      ? m.search.catalogCountUnknown
      : result.resultCount === 1
        ? partialCoverage
          ? m.search.partialResultCountOne
          : m.search.resultCountOne
        : (partialCoverage
            ? m.search.partialResultCountOther
            : m.search.resultCountOther
          ).replace("{count}", String(result.resultCount));

  function clearFilters() {
    replaceUrlState({
      players: null,
      maxMinutes: null,
      complexity: null,
      category: null,
      mechanic: null,
      type: null,
    });
  }

  function resetSearch() {
    setQueryDraft((current) => ({ ...current, value: "" }));
    replaceUrlState({ q: "" });
  }

  function changeLayout(layout: CatalogDiscoveryLayout) {
    window.localStorage.setItem(CATALOG_LAYOUT_STORAGE_KEY, layout);
    replaceUrlState({ layout });
  }

  async function loadMore() {
    const cursor = result?.pageInfo.nextCursor;
    if (!cursor || loadMoreState === "loading") return;
    setLoadMoreRequest({ fetchKey, status: "loading" });
    try {
      const payload = await fetchDiscoveryPage(
        toCatalogDiscoveryRequestSearchParams(urlState, cursor),
      );
      const nextPage = Math.min(
        urlState.page + 1,
        MAX_RESTORABLE_DISCOVERY_PAGES,
      );
      const nextFetchKey = discoveryFetchKey(requestKey, nextPage, retryNonce);
      setPageState((current) =>
        current.fetchKey === fetchKey
          ? {
              ...current,
              fetchKey: nextFetchKey,
              items: mergeUniqueItems(current.items, payload.items),
              result: {
                ...payload,
                detailHydration: current.result?.detailHydration,
              },
            }
          : current,
      );
      hydratedFetchKey.current = nextFetchKey;
      setLoadMoreRequest({ fetchKey: nextFetchKey, status: "idle" });
      replaceUrlState({ page: nextPage });
    } catch (error) {
      if (error instanceof DiscoveryRequestError && error.status === 400) {
        setSnapshotNoticeKey(requestKey);
        setRetryNonce((current) => current + 1);
        return;
      }
      setLoadMoreRequest({ fetchKey, status: "error" });
    }
  }

  return (
    <>
      <section className="border-line bg-surface mt-8 rounded-[2rem] border p-4 shadow-xs sm:p-6">
        <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-brand inline-flex items-center gap-2 text-sm font-black">
              <Sparkles aria-hidden="true" className="size-4" />
              {m.search.findYourFitEyebrow}
            </p>
            <h2 className="mt-1 text-2xl font-black tracking-[-0.035em]">
              {m.search.findYourFitTitle}
            </h2>
            <p className="text-muted mt-1 max-w-2xl leading-6">
              {m.search.findYourFitDescription}
            </p>
          </div>
          <BggAttribution locale={locale} compact />
        </div>

        <label
          htmlFor="game-search"
          className="text-ink mt-6 block text-sm font-bold"
        >
          {m.search.label}
        </label>
        <div className="relative mt-2">
          <Search
            aria-hidden="true"
            className="text-muted pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2"
          />
          <input
            id="game-search"
            type="search"
            autoComplete="off"
            maxLength={100}
            value={queryInput}
            onChange={(event) =>
              setQueryDraft((current) => ({
                ...current,
                value: event.target.value,
              }))
            }
            placeholder={m.search.placeholder}
            className="border-strong bg-canvas text-ink placeholder:text-subtle focus:border-brand focus:ring-brand/18 min-h-14 w-full appearance-none rounded-2xl border pr-12 pl-12 text-base transition-colors outline-none focus:ring-3 [&::-webkit-search-cancel-button]:hidden"
          />
          {queryInput && (
            <button
              type="button"
              onClick={resetSearch}
              className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand absolute top-1/2 right-1.5 grid size-11 -translate-y-1/2 place-items-center rounded-xl focus-visible:outline-3"
              aria-label={m.common.actions.clear}
            >
              <X aria-hidden="true" className="size-5" />
            </button>
          )}
        </div>
        {queryInput.trim().length === 1 && (
          <p className="text-muted mt-2 text-sm">
            {m.search.minCharacters.replace("{min}", "2")}
          </p>
        )}

        <div className="border-line mt-6 border-t pt-5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="inline-flex items-center gap-2 font-black">
              <SlidersHorizontal aria-hidden="true" className="size-4" />
              {m.search.filtersTitle}
            </h3>
            {activeFilterCount > 0 && (
              <button
                type="button"
                onClick={clearFilters}
                className="text-brand hover:bg-brand-soft focus-visible:outline-brand min-h-10 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
              >
                {m.common.actions.clearAll} ·{" "}
                {m.search.activeFilters.replace(
                  "{count}",
                  String(activeFilterCount),
                )}
              </button>
            )}
          </div>

          <div className="mt-3 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <FilterSelect
              label={m.search.playersFilter}
              value={valueOrAny(urlState.players)}
              onChange={(value) =>
                replaceUrlState({ players: numberOrNull(value) })
              }
              options={[
                ["any", "Any group size"],
                ...[1, 2, 3, 4, 5, 6, 7, 8].map(
                  (count) =>
                    [
                      String(count),
                      `${count} ${count === 1 ? "player" : "players"}`,
                    ] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.timeFilter}
              value={valueOrAny(urlState.maxMinutes)}
              onChange={(value) =>
                replaceUrlState({ maxMinutes: numberOrNull(value) })
              }
              options={[
                ["any", "Any length"],
                ...[20, 30, 45, 60, 90, 120, 180].map(
                  (minutes) =>
                    [String(minutes), `Up to ${minutes} min`] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.complexityFilter}
              value={urlState.complexity ?? "any"}
              onChange={(value) =>
                replaceUrlState({
                  complexity:
                    value === "any"
                      ? null
                      : (value as CatalogDiscoveryUrlState["complexity"]),
                })
              }
              options={[
                ["any", "Any complexity"],
                ["light", "Light · up to 1.5"],
                ["easy", "Easy to learn · 1.5–2.5"],
                ["medium", "Medium · 2.5–3.5"],
                ["heavy", "Heavy · 3.5–4.25"],
                ["very-heavy", "Very heavy · 4.25–5"],
              ]}
            />
            <FilterSelect
              label={m.search.typeFilter}
              value={urlState.type ?? "any"}
              onChange={(value) =>
                replaceUrlState({
                  type:
                    value === "any"
                      ? null
                      : (value as CatalogDiscoveryUrlState["type"]),
                })
              }
              options={[
                ["any", "All game types"],
                ["boardgame", "Base games"],
                ["boardgameexpansion", "Expansions"],
              ]}
            />
            <FilterSelect
              label={m.search.categoryFilter}
              value={urlState.category ?? "any"}
              onChange={(value) =>
                replaceUrlState({ category: value === "any" ? null : value })
              }
              options={[
                ["any", "Any category"],
                ...categoryOptions.map(
                  (option) => [option, catalogText(option)] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.mechanicFilter}
              value={urlState.mechanic ?? "any"}
              onChange={(value) =>
                replaceUrlState({ mechanic: value === "any" ? null : value })
              }
              options={[
                ["any", "Any mechanic"],
                ...mechanicOptions.map(
                  (option) => [option, catalogText(option)] as const,
                ),
              ]}
            />
            <FilterSelect
              label={m.search.sortLabel}
              value={urlState.sort}
              onChange={(value) =>
                replaceUrlState({
                  sort: value as CatalogDiscoveryUrlState["sort"],
                })
              }
              options={[
                ...(isSearching
                  ? [["relevance", m.search.sortRelevance] as const]
                  : []),
                ["rank", m.search.sortRank],
                ["rating-ranked", "BGG user average: ranked games only"],
                ["rating", m.search.sortRating],
                ["name", m.search.sortName],
                ["year", m.search.sortYearNewest],
                ["complexity", m.search.sortComplexity],
              ]}
            />
          </div>
        </div>

        {activeFilterCount > 0 && (
          <div
            aria-label="Active filters"
            className="mt-4 flex flex-wrap gap-2"
          >
            {(
              [
                ["players", "Players", urlState.players],
                ["maxMinutes", "Up to minutes", urlState.maxMinutes],
                ["complexity", "Complexity", urlState.complexity],
                ["category", "Category", urlState.category],
                ["mechanic", "Mechanic", urlState.mechanic],
                [
                  "type",
                  "Game type",
                  urlState.type === "boardgame"
                    ? "Base games"
                    : urlState.type === "boardgameexpansion"
                      ? "Expansions"
                      : null,
                ],
              ] as const
            ).map(
              ([key, label, value]) =>
                value !== null && (
                  <button
                    key={key}
                    type="button"
                    onClick={() => replaceUrlState({ [key]: null })}
                    aria-label={`Remove ${label} filter`}
                    className="border-brand/20 bg-brand-soft text-brand-ink hover:bg-surface focus-visible:outline-brand inline-flex min-h-11 max-w-full items-center gap-2 rounded-full border px-4 text-sm focus-visible:outline-3 focus-visible:outline-offset-2"
                  >
                    <span className="min-w-0 break-words">
                      <span className="font-semibold">{label}:</span>{" "}
                      {catalogText(String(value))}
                    </span>
                    <span aria-hidden="true" className="text-lg">
                      &times;
                    </span>
                  </button>
                ),
            )}
          </div>
        )}

        {(urlState.sort === "rating" || urlState.sort === "rating-ranked") && (
          <p className="text-muted mt-3 text-sm" role="note">
            User averages are different from BGG rank. Games with few votes can
            have very high averages.
            {urlState.sort === "rating-ranked" &&
              " Showing only games with a BGG rank."}
          </p>
        )}
        {featuredCategories.length > 0 && (
          <div className="mt-5">
            <p className="text-muted text-xs font-black tracking-[0.08em] uppercase">
              {m.search.browseCategories}
            </p>
            <div className="mt-2 flex flex-wrap gap-2">
              {[
                ...new Set([
                  ...(urlState.category ? [urlState.category] : []),
                  ...featuredCategories,
                ]),
              ]
                .slice(0, 6)
                .map((category) => (
                  <button
                    key={catalogText(category)}
                    type="button"
                    aria-pressed={urlState.category === category}
                    onClick={() =>
                      replaceUrlState({
                        category:
                          urlState.category === category ? null : category,
                      })
                    }
                    className={`focus-visible:outline-brand min-h-10 shrink-0 rounded-full border px-3.5 text-sm font-bold focus-visible:outline-3 ${
                      urlState.category === category
                        ? "border-brand bg-brand text-white"
                        : "border-line bg-canvas text-muted hover:border-brand hover:text-ink"
                    }`}
                  >
                    {catalogText(category)}
                  </button>
                ))}
              <CategoryBrowser
                options={categoryOptions}
                selected={urlState.category}
                onChange={(category) => replaceUrlState({ category })}
              />
            </div>
          </div>
        )}
      </section>

      <section className="mt-8">
        {loadState === "loading" || queryPending ? (
          <LoadingResults
            slow={isSlow}
            locale={locale}
            layout={urlState.layout}
          />
        ) : loadState === "error" ? (
          <ErrorState
            title={m.search.unavailableTitle}
            description={m.search.unavailableDescription}
            retryLabel={m.common.actions.retry}
            onRetry={() => setRetryNonce((current) => current + 1)}
          />
        ) : (
          <>
            <div className="mb-4 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
              <div>
                <p className="text-brand inline-flex items-center gap-2 text-sm font-black">
                  <Database aria-hidden="true" className="size-4" />
                  {partialCoverage
                    ? m.search.partialCatalogEyebrow
                    : m.search.catalogEyebrow}
                </p>
                <h2 className="mt-1 text-2xl font-black tracking-[-0.035em]">
                  <span role="status" aria-live="polite" aria-atomic="true">
                    {countMessage}
                  </span>
                </h2>
                <p className="text-muted mt-1 max-w-3xl text-sm leading-6 text-pretty">
                  {m.search.catalogDescription}
                </p>
              </div>
              <LayoutSelector
                locale={locale}
                value={urlState.layout}
                onChange={changeLayout}
              />
            </div>

            {partialCoverage && (
              <p
                className="border-warning-strong/30 bg-warning-soft text-warning-ink mb-4 rounded-2xl border px-4 py-3 text-sm leading-6"
                role="note"
              >
                {m.search.partialCoverageNotice}
              </p>
            )}

            {snapshotRefreshed && (
              <p
                className="border-warning-strong/30 bg-warning-soft text-warning-ink mb-4 rounded-2xl border px-4 py-3 text-sm font-semibold"
                role="status"
              >
                {m.search.snapshotRefreshed}
              </p>
            )}

            {result && (
              <div className="mb-4">
                <CatalogFreshness
                  cache="fresh"
                  fetchedAt={result.catalogSnapshotAt}
                  locale={locale}
                />
              </div>
            )}

            {items.length > 0 ? (
              <>
                <DiscoveryResults
                  items={items}
                  layout={urlState.layout}
                  locale={locale}
                />
                {result?.pageInfo.hasNextPage && (
                  <div className="mt-5 text-center">
                    <button
                      type="button"
                      onClick={() => void loadMore()}
                      disabled={loadMoreState === "loading"}
                      className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl border px-5 font-bold focus-visible:outline-3 disabled:cursor-wait disabled:opacity-70"
                    >
                      {loadMoreState === "loading"
                        ? m.search.loadingMore
                        : m.common.actions.loadMore}
                    </button>
                    {loadMoreState === "error" && (
                      <p className="text-warning-ink mt-2 text-sm" role="alert">
                        {m.search.loadMoreError}{" "}
                        <button
                          type="button"
                          className="focus-visible:outline-brand font-black underline underline-offset-2 focus-visible:outline-3"
                          onClick={() => void loadMore()}
                        >
                          {m.common.actions.retry}
                        </button>
                      </p>
                    )}
                  </div>
                )}
              </>
            ) : (
              <div className="border-line bg-surface rounded-3xl border px-5 py-14 text-center">
                <h2 className="text-2xl font-black tracking-[-0.03em]">
                  {partialCoverage
                    ? m.search.partialEmptyTitle
                    : isSearching
                      ? m.search.noResultsTitle.replace(
                          "{query}",
                          urlState.q.trim(),
                        )
                      : m.search.noFilteredGamesTitle}
                </h2>
                <p className="text-muted mx-auto mt-2 max-w-lg leading-7 text-pretty">
                  {partialCoverage
                    ? m.search.partialEmptyDescription
                    : m.search.noResultsDescription}
                </p>
                {activeFilterCount > 0 && (
                  <button
                    type="button"
                    onClick={clearFilters}
                    className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-5 inline-flex min-h-11 items-center rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
                  >
                    {m.common.actions.clearAll}
                  </button>
                )}
              </div>
            )}
          </>
        )}
      </section>
    </>
  );
}

function LayoutSelector({
  locale,
  value,
  onChange,
}: {
  locale: Locale;
  value: CatalogDiscoveryLayout;
  onChange: (layout: CatalogDiscoveryLayout) => void;
}) {
  const m = getMessages(locale);
  const options = [
    { value: "cards" as const, label: m.search.layoutCards, icon: Grid2X2 },
    { value: "list" as const, label: m.search.layoutList, icon: List },
    {
      value: "table" as const,
      label: m.search.layoutTable,
      icon: TableProperties,
    },
  ];
  return (
    <div>
      <p className="text-muted mb-1.5 text-xs font-black tracking-wide uppercase">
        {m.search.layoutLabel}
      </p>
      <div
        className="border-line bg-surface inline-flex rounded-xl border p-1"
        role="group"
        aria-label={m.search.layoutLabel}
      >
        {options.map((option) => {
          const Icon = option.icon;
          return (
            <button
              key={option.value}
              type="button"
              aria-pressed={value === option.value}
              onClick={() => onChange(option.value)}
              className={`focus-visible:outline-brand inline-flex min-h-10 items-center gap-2 rounded-lg px-3 text-sm font-bold focus-visible:outline-3 ${
                value === option.value
                  ? "bg-brand text-white"
                  : "text-muted hover:bg-brand-soft hover:text-ink"
              }`}
            >
              <Icon aria-hidden="true" className="size-4" />
              <span className="hidden sm:inline">{option.label}</span>
              <span className="sr-only sm:hidden">{option.label}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function FilterSelect({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: string;
  options: ReadonlyArray<readonly [string, string]>;
  onChange: (value: string) => void;
}) {
  return (
    <label className="text-muted grid gap-1.5 text-sm font-bold">
      {label}
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className="border-line bg-canvas text-ink focus:border-brand focus:ring-brand/18 min-h-11 min-w-0 rounded-xl border px-3 outline-none focus:ring-3"
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </label>
  );
}

function LoadingResults({
  slow,
  locale,
  layout,
}: {
  slow: boolean;
  locale: Locale;
  layout: CatalogDiscoveryLayout;
}) {
  const m = getMessages(locale);
  return (
    <div role="status" aria-busy="true">
      <p className="text-muted text-sm font-bold">
        {slow ? m.search.slowTitle : m.search.searching}
      </p>
      {slow && (
        <p className="text-muted mt-1 text-sm leading-6 text-pretty">
          {m.search.slowDescription}
        </p>
      )}
      <div
        className={`mt-3 grid gap-3 ${
          layout === "cards" ? "sm:grid-cols-2 lg:grid-cols-3" : ""
        }`}
      >
        {[0, 1, 2, 3, 4, 5].map((item) => (
          <div
            key={item}
            className={`bg-surface-strong animate-pulse motion-reduce:animate-none ${
              layout === "cards"
                ? "aspect-[4/5] rounded-3xl"
                : "h-32 rounded-2xl"
            }`}
          />
        ))}
      </div>
    </div>
  );
}

function ErrorState({
  title,
  description,
  retryLabel,
  onRetry,
}: {
  title: string;
  description: string;
  retryLabel: string;
  onRetry: () => void;
}) {
  return (
    <div
      className="border-warning-strong/30 bg-warning-soft rounded-3xl border px-5 py-8"
      role="alert"
    >
      <h2 className="text-warning-ink text-xl font-black">{title}</h2>
      <p className="text-warning-ink/80 mt-2 leading-7">{description}</p>
      <button
        type="button"
        onClick={onRetry}
        className="bg-warning-ink focus-visible:outline-brand mt-4 min-h-11 rounded-xl px-4 font-bold text-white focus-visible:outline-3"
      >
        {retryLabel}
      </button>
    </div>
  );
}

async function fetchDiscoveryPage(
  params: URLSearchParams,
  signal?: AbortSignal,
): Promise<CatalogDiscoveryResult> {
  const response = await fetch(`/api/catalog/discover?${params.toString()}`, {
    signal,
    headers: { accept: "application/json" },
  });
  const payload = (await response.json().catch(() => null)) as unknown;
  if (!response.ok) {
    throw new DiscoveryRequestError(response.status);
  }
  if (!isDiscoveryResult(payload)) {
    throw new DiscoveryRequestError(502);
  }
  return payload;
}

async function fetchDiscoveryPages(
  firstPageParams: URLSearchParams,
  targetPage: number,
  signal?: AbortSignal,
): Promise<CatalogDiscoveryResult> {
  const items: CatalogDiscoveryItem[] = [];
  const params = new URLSearchParams(firstPageParams);
  let currentPage = 1;
  let latest: CatalogDiscoveryResult | null = null;

  while (currentPage <= targetPage) {
    latest = await fetchDiscoveryPage(params, signal);
    items.push(...latest.items);
    const cursor = latest.pageInfo.nextCursor;
    if (currentPage === targetPage || !cursor) break;
    params.set("cursor", cursor);
    currentPage += 1;
  }

  if (!latest) throw new DiscoveryRequestError(502);
  return { ...latest, items: mergeUniqueItems([], items) };
}

class DiscoveryRequestError extends Error {
  constructor(readonly status: number) {
    super("Catalog discovery request failed");
  }
}

function isDiscoveryResult(value: unknown): value is CatalogDiscoveryResult {
  if (!value || typeof value !== "object") return false;
  const candidate = value as Partial<CatalogDiscoveryResult>;
  return (
    Array.isArray(candidate.items) &&
    Boolean(candidate.pageInfo) &&
    typeof candidate.pageInfo?.hasNextPage === "boolean" &&
    typeof candidate.catalogSnapshotAt === "string" &&
    typeof candidate.requestId === "string"
  );
}

function isAbortError(error: unknown) {
  return error instanceof DOMException && error.name === "AbortError";
}

function mergeUniqueItems(
  current: CatalogDiscoveryItem[],
  next: CatalogDiscoveryItem[],
) {
  const merged = new Map(current.map((item) => [item.bggId, item]));
  next.forEach((item) => merged.set(item.bggId, item));
  return [...merged.values()];
}

function discoveryFetchKey(
  requestKey: string,
  page: number,
  retryNonce: number,
) {
  return `${requestKey}:page=${page}:retry=${retryNonce}`;
}

function valueOrAny(value: number | null) {
  return value === null ? "any" : String(value);
}

function numberOrNull(value: string) {
  return value === "any" ? null : Number(value);
}

function uniqueSorted(values: string[]): string[] {
  return [...new Set(values)].sort((left, right) =>
    left.localeCompare(right, "en", { sensitivity: "base" }),
  );
}

function topValues(values: string[], limit: number): string[] {
  const counts = new Map<string, number>();
  values.forEach((value) => counts.set(value, (counts.get(value) ?? 0) + 1));
  return [...counts]
    .sort(
      ([left, leftCount], [right, rightCount]) =>
        rightCount - leftCount ||
        left.localeCompare(right, "en", { sensitivity: "base" }),
    )
    .slice(0, limit)
    .map(([value]) => value);
}
