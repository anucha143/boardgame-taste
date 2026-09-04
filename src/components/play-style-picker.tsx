"use client";

import { ArrowDown, ArrowUp, Check } from "lucide-react";

import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import type { ProfilePlayStyle } from "@/modules/demo/types";
import { PROFILE_PLAY_STYLES } from "@/modules/profiles/play-styles";

export function PlayStylePicker({
  locale,
  value,
  onChange,
}: {
  locale: Locale;
  value: ProfilePlayStyle[];
  onChange: (value: ProfilePlayStyle[]) => void;
}) {
  const m = getMessages(locale);
  const labels: Record<ProfilePlayStyle, string> = {
    casual: m.onboarding.playStyleCasual,
    competitive: m.onboarding.playStyleCompetitive,
    cooperative: m.onboarding.playStyleCooperative,
    strategic: m.onboarding.playStyleStrategic,
    social: m.onboarding.playStyleSocial,
    solo: m.onboarding.playStyleSolo,
    thematic: m.onboarding.playStyleThematic,
    party: m.onboarding.playStyleParty,
  };

  return (
    <fieldset>
      <legend className="font-black">{m.onboarding.playStyleLabel}</legend>
      <p className="text-muted mt-1 text-sm leading-6">
        {m.onboarding.playStylesHint}
      </p>
      {value.length > 0 && (
        <ol className="mt-3 grid gap-2">
          {value.map((style, index) => (
            <li
              key={style}
              className="border-brand/25 bg-brand-soft text-brand-ink flex min-h-12 items-center gap-2 rounded-xl border p-2"
            >
              <span className="bg-brand grid size-6 shrink-0 place-items-center rounded-full text-xs font-black text-white">
                {index + 1}
              </span>
              <span className="min-w-0 flex-1 truncate text-sm font-black">
                {labels[style]}
              </span>
              <button
                type="button"
                aria-label={`Move ${labels[style]} up`}
                disabled={index === 0}
                onClick={() => {
                  const next = [...value];
                  [next[index - 1], next[index]] = [
                    next[index]!,
                    next[index - 1]!,
                  ];
                  onChange(next);
                }}
                className="hover:bg-surface focus-visible:outline-brand grid size-8 place-items-center rounded-lg focus-visible:outline-3 disabled:opacity-30"
              >
                <ArrowUp aria-hidden="true" className="size-4" />
              </button>
              <button
                type="button"
                aria-label={`Move ${labels[style]} down`}
                disabled={index === value.length - 1}
                onClick={() => {
                  const next = [...value];
                  [next[index], next[index + 1]] = [
                    next[index + 1]!,
                    next[index]!,
                  ];
                  onChange(next);
                }}
                className="hover:bg-surface focus-visible:outline-brand grid size-8 place-items-center rounded-lg focus-visible:outline-3 disabled:opacity-30"
              >
                <ArrowDown aria-hidden="true" className="size-4" />
              </button>
            </li>
          ))}
        </ol>
      )}
      <div className="mt-3 grid gap-2 sm:grid-cols-2 xl:grid-cols-4">
        {PROFILE_PLAY_STYLES.map((style) => {
          const checked = value.includes(style);
          const disabled = !checked && value.length >= 3;
          return (
            <label
              key={style}
              className={cn(
                "flex min-h-12 items-center gap-3 rounded-xl border px-3 font-bold",
                checked
                  ? "border-brand bg-brand-soft text-brand-ink"
                  : "border-line bg-canvas",
                disabled ? "cursor-not-allowed opacity-50" : "cursor-pointer",
              )}
            >
              <input
                type="checkbox"
                value={style}
                checked={checked}
                disabled={disabled}
                onChange={() =>
                  onChange(
                    checked
                      ? value.filter((item) => item !== style)
                      : [...value, style],
                  )
                }
                className="sr-only"
              />
              <span
                aria-hidden="true"
                className={cn(
                  "grid size-5 shrink-0 place-items-center rounded-md border",
                  checked
                    ? "border-brand bg-brand text-white"
                    : "border-strong",
                )}
              >
                {checked && <Check className="size-3.5" />}
              </span>
              {labels[style]}
            </label>
          );
        })}
      </div>
      <p className="text-muted mt-2 text-right text-xs font-bold tabular-nums">
        {value.length}/3
      </p>
    </fieldset>
  );
}
