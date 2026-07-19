"use client";

import { CheckCircle2, Flag, Send } from "lucide-react";
import { FormEvent, useState } from "react";

import { getMessages, type Locale } from "@/i18n";

type Reason =
  | "harassment"
  | "explicit"
  | "impersonation"
  | "personal_info"
  | "spam"
  | "copyright"
  | "other";

export function ReportForm({
  locale,
  username,
}: {
  locale: Locale;
  username: string;
}) {
  const m = getMessages(locale);
  const [reason, setReason] = useState<Reason | "">("");
  const [details, setDetails] = useState("");
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [reference, setReference] = useState<string | null>(null);

  const reasons: Array<[Reason, string]> = [
    ["harassment", m.moderation.reasonHarassment],
    ["explicit", m.moderation.reasonExplicit],
    ["impersonation", m.moderation.reasonImpersonation],
    ["personal_info", m.moderation.reasonPersonalInfo],
    ["spam", m.moderation.reasonSpam],
    ["copyright", m.moderation.reasonCopyright],
    ["other", m.moderation.reasonOther],
  ];

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!reason) {
      setError(m.common.validation.required);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await fetch("/api/reports", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ username, reason, details }),
      });
      const result = (await response.json()) as {
        reference?: string;
        error?: { code: string };
      };
      if (!response.ok) {
        setError(
          response.status === 429
            ? m.moderation.rateLimited
            : m.common.states.error,
        );
        return;
      }
      setReference(result.reference ?? "");
    } catch {
      setError(m.common.states.offline);
    } finally {
      setSubmitting(false);
    }
  }

  if (reference !== null) {
    return (
      <div className="text-center" role="status">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
          {m.moderation.reportSuccessTitle}
        </h1>
        <p className="mt-3 text-pretty leading-7 text-muted">
          {m.moderation.reportSuccessDescription.replace(
            "{reference}",
            reference,
          )}
        </p>
        <p className="mt-4 rounded-xl bg-surface-strong px-4 py-3 font-mono font-bold tracking-wide text-ink">
          {reference}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <span className="grid size-12 place-items-center rounded-2xl bg-danger-soft text-danger">
        <Flag aria-hidden="true" className="size-5" />
      </span>
      <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
        {m.moderation.reportTitle}
      </h1>
      <p className="mt-2 text-pretty leading-7 text-muted">
        {m.moderation.reportDescription}
      </p>
      <p className="mt-3 rounded-xl bg-surface-strong px-3 py-2 text-sm font-bold text-muted">
        @{username}
      </p>
      <fieldset className="mt-6">
        <legend className="font-black">{m.moderation.reasonLabel}</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {reasons.map(([value, label]) => (
            <label
              key={value}
              className="flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border border-line bg-canvas px-3 font-semibold has-checked:border-brand has-checked:bg-brand-soft"
            >
              <input
                type="radio"
                name="reason"
                value={value}
                checked={reason === value}
                onChange={() => {
                  setReason(value);
                  setError("");
                }}
                className="size-4 accent-brand"
              />
              {label}
            </label>
          ))}
        </div>
      </fieldset>
      <label className="mt-5 grid gap-2 text-sm font-bold">
        {m.moderation.detailsLabel} ({m.common.labels.optional})
        <textarea
          rows={5}
          maxLength={2000}
          value={details}
          onChange={(event) => setDetails(event.target.value)}
          className="resize-y rounded-xl border border-strong bg-canvas p-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18"
        />
        <span className="text-right font-normal tabular-nums text-muted">
          {details.length}/2000
        </span>
      </label>
      {error && (
        <p role="alert" className="mt-3 rounded-xl bg-danger-soft px-3 py-2 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand disabled:opacity-60"
      >
        <Send aria-hidden="true" className="size-4" />
        {submitting ? m.common.states.saving : m.moderation.submitReport}
      </button>
    </form>
  );
}
