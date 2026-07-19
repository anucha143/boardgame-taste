"use client";

import { Check } from "lucide-react";

import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import {
  PREFERENCE_CATEGORIES,
  PREFERENCE_MECHANICS,
} from "@/modules/profiles/preference-options";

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
  function toggle(option: string) {
    onChange(
      selected.includes(option)
        ? selected.filter((value) => value !== option)
        : [...selected, option],
    );
  }

  return (
    <fieldset>
      <legend className="font-black">{label}</legend>
      <div className="mt-3 flex flex-wrap gap-2">
        {options.map((option) => {
          const active = selected.includes(option);
          return (
            <label
              key={option}
              className={cn(
                "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-full border px-3.5 text-sm font-bold focus-within:outline-3 focus-within:outline-brand",
                active
                  ? "border-brand bg-brand-soft text-brand-ink"
                  : "border-line bg-canvas text-muted hover:border-brand/50 hover:text-ink",
              )}
            >
              <input
                type="checkbox"
                name={name}
                value={option}
                checked={active}
                onChange={() => toggle(option)}
                className="sr-only"
              />
              {active && <Check aria-hidden="true" className="size-3.5" />}
              {option}
            </label>
          );
        })}
      </div>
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
    <div className="grid gap-6">
      <ChoiceGroup
        label={m.onboarding.mechanicsLabel}
        name="favorite-mechanics"
        options={PREFERENCE_MECHANICS}
        selected={mechanics}
        onChange={onMechanicsChange}
      />
      <ChoiceGroup
        label={m.onboarding.categoriesLabel}
        name="favorite-categories"
        options={PREFERENCE_CATEGORIES}
        selected={categories}
        onChange={onCategoriesChange}
      />
    </div>
  );
}
