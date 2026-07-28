"use client";

import { Check, Search, X } from "lucide-react";
import { useMemo, useState } from "react";

import { BggAttribution } from "@/components/bgg-attribution";
import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import {
  PREFERENCE_CATEGORIES,
  PREFERENCE_MECHANICS,
} from "@/modules/profiles/preference-options";

const INITIAL_VISIBLE_OPTIONS = 18;
const MAX_SELECTIONS = 30;

function ChoiceGroup({
  label,
  name,
  options,
  selected,
  onChange,
}: {
  label: string;
  name: string;
  options: readonly string[];
  selected: readonly string[];
  onChange: (values: string[]) => void;
}) {
  const [query, setQuery] = useState("");
  const [expanded, setExpanded] = useState(false);
  const normalizedQuery = query.trim().toLocaleLowerCase("en-US");
  const matches = useMemo(
    () =>
      options.filter((option) =>
        option.toLocaleLowerCase("en-US").includes(normalizedQuery),
      ),
    [normalizedQuery, options],
  );
  const visible =
    normalizedQuery || expanded
      ? matches
      : matches.slice(0, INITIAL_VISIBLE_OPTIONS);
  const selectedSet = new Set(selected);
  const atLimit = selected.length >= MAX_SELECTIONS;

  function toggle(option: string) {
    if (!selectedSet.has(option) && atLimit) return;
    onChange(
      selectedSet.has(option)
        ? selected.filter((value) => value !== option)
        : [...selected, option],
    );
  }

  return (
    <fieldset className="border-line bg-canvas rounded-3xl border p-4 sm:p-5">
      <legend className="font-black">{label}</legend>
      <p className="text-muted -mt-5 text-right text-xs font-bold">
        {selected.length} selected
      </p>

      {selected.length > 0 && (
        <div
          className="mt-3 flex flex-wrap gap-2"
          aria-label={`Selected ${label}`}
        >
          {selected.map((option) => (
            <button
              key={option}
              type="button"
              onClick={() => toggle(option)}
              className="bg-brand focus-visible:outline-brand inline-flex min-h-9 items-center gap-1.5 rounded-full px-3 text-xs font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
              aria-label={`Remove ${option}`}
            >
              {option}
              <X aria-hidden="true" className="size-3.5" />
            </button>
          ))}
        </div>
      )}

      <label className="relative mt-4 block">
        <span className="sr-only">Search {label}</span>
        <Search
          aria-hidden="true"
          className="text-muted pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2"
        />
        <input
          type="search"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={`Search ${label.toLocaleLowerCase()}…`}
          className="border-strong bg-surface focus:border-brand focus:ring-brand/18 min-h-11 w-full appearance-none rounded-xl border pr-10 pl-10 text-sm outline-none focus:ring-3 [&::-webkit-search-cancel-button]:hidden"
        />
        {query && (
          <button
            type="button"
            onClick={() => setQuery("")}
            className="text-muted hover:text-ink focus-visible:outline-brand absolute top-1/2 right-1 grid size-9 -translate-y-1/2 place-items-center rounded-lg focus-visible:outline-3"
            aria-label="Clear taxonomy search"
          >
            <X aria-hidden="true" className="size-4" />
          </button>
        )}
      </label>

      <div className="mt-3 flex flex-wrap gap-2">
        {visible.map((option) => {
          const active = selectedSet.has(option);
          return (
            <label
              key={option}
              className={cn(
                "focus-within:outline-brand inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-sm font-bold focus-within:outline-3",
                active
                  ? "border-brand bg-brand-soft text-brand-ink cursor-pointer"
                  : atLimit
                    ? "border-line bg-surface text-subtle cursor-not-allowed opacity-55"
                    : "border-line bg-surface text-muted hover:border-brand/50 hover:text-ink cursor-pointer",
              )}
            >
              <input
                type="checkbox"
                name={name}
                value={option}
                checked={active}
                disabled={!active && atLimit}
                onChange={() => toggle(option)}
                className="sr-only"
              />
              {active && <Check aria-hidden="true" className="size-3.5" />}
              {option}
            </label>
          );
        })}
      </div>

      {visible.length === 0 && (
        <p className="text-muted mt-4 text-sm">
          No matching options. Try a shorter search.
        </p>
      )}
      {!normalizedQuery && matches.length > INITIAL_VISIBLE_OPTIONS && (
        <button
          type="button"
          onClick={() => setExpanded((current) => !current)}
          className="text-brand hover:bg-brand-soft focus-visible:outline-brand mt-4 min-h-10 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
        >
          {expanded ? "Show fewer" : `Show all ${matches.length} options`}
        </button>
      )}
      {atLimit && (
        <p className="text-warning-ink mt-3 text-xs font-semibold">
          You can choose up to {MAX_SELECTIONS} options.
        </p>
      )}
    </fieldset>
  );
}

export function TaxonomyPreferencePicker({
  locale,
  mechanics,
  categories,
  onMechanicsChange,
  onCategoriesChange,
}: {
  locale: Locale;
  mechanics: readonly string[];
  categories: readonly string[];
  onMechanicsChange: (values: string[]) => void;
  onCategoriesChange: (values: string[]) => void;
}) {
  const m = getMessages(locale);
  return (
    <div className="grid gap-5">
      <ChoiceGroup
        label={m.onboarding.categoriesLabel}
        name="favorite-categories"
        options={PREFERENCE_CATEGORIES}
        selected={categories}
        onChange={onCategoriesChange}
      />
      <ChoiceGroup
        label={m.onboarding.mechanicsLabel}
        name="favorite-mechanics"
        options={PREFERENCE_MECHANICS}
        selected={mechanics}
        onChange={onMechanicsChange}
      />
      <div className="flex justify-end">
        <BggAttribution locale={locale} compact />
      </div>
    </div>
  );
}
