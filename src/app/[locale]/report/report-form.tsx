"use client";

import { CheckCircle2, Flag, Send } from "lucide-react";
import { FormEvent, useState } from "react";

import { edgeApiFetch } from "@/lib/edge-api.client";
import { useDemoStore } from "@/modules/demo/store";
import Link from "next/link";
import { getMessages, localizedPath, type Locale } from "@/i18n";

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
  const store = useDemoStore();
  const own =
    store.authenticated &&
    store.profile.username.toLowerCase() === username.toLowerCase();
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
    if (own || !store.hydrated) return;
    if (!reason) {
      setError(m.common.validation.required);
      return;
    }
    setSubmitting(true);
    setError("");
    try {
      const response = await (
        store.dataMode === "supabase" ? edgeApiFetch : fetch
      )("/api/reports", {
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
          result.error?.code === "REPORT_SELF_NOT_ALLOWED"
            ? "You cannot report your own profile."
            : response.status === 429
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

  if (!store.hydrated) return <p role="status">{m.common.states.loading}</p>;
  if (own)
    return (
      <div className="grid gap-4">
        <h1 className="text-2xl font-black">This is your profile</h1>
        <p className="text-muted">
          You cannot report your own profile. You can edit your information or
          change what other people can see in Settings.
        </p>
        <Link
          href={localizedPath(locale, "/settings?section=privacy")}
          className="text-brand min-h-11 content-center font-bold underline"
        >
          Open privacy settings
        </Link>
      </div>
    );

  if (reference !== null) {
    return (
      <div className="text-center" role="status">
        <span className="bg-brand-soft text-brand mx-auto grid size-14 place-items-center rounded-full">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
          {m.moderation.reportSuccessTitle}
        </h1>
        <p className="text-muted mt-3 leading-7 text-pretty">
          {m.moderation.reportSuccessDescription.replace(
            "{reference}",
            reference,
          )}
        </p>
        <p className="bg-surface-strong text-ink mt-4 rounded-xl px-4 py-3 font-mono font-bold tracking-wide">
          {reference}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <span className="bg-danger-soft text-danger grid size-12 place-items-center rounded-2xl">
        <Flag aria-hidden="true" className="size-5" />
      </span>
      <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
        {m.moderation.reportTitle}
      </h1>
      <p className="text-muted mt-2 leading-7 text-pretty">
        {m.moderation.reportDescription}
      </p>
      <p className="bg-surface-strong text-muted mt-3 rounded-xl px-3 py-2 text-sm font-bold">
        @{username}
      </p>
      <fieldset className="mt-6">
        <legend className="font-black">{m.moderation.reasonLabel}</legend>
        <div className="mt-3 grid gap-2 sm:grid-cols-2">
          {reasons.map(([value, label]) => (
            <label
              key={value}
              className="border-line bg-canvas has-checked:border-brand has-checked:bg-brand-soft flex min-h-11 cursor-pointer items-center gap-3 rounded-xl border px-3 font-semibold"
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
                className="accent-brand size-4"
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
          className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 resize-y rounded-xl border p-3 outline-none focus:ring-3"
        />
        <span className="text-muted text-right font-normal tabular-nums">
          {details.length}/2000
        </span>
      </label>
      {error && (
        <p
          role="alert"
          className="bg-danger-soft text-danger mt-3 rounded-xl px-3 py-2 text-sm font-semibold"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={submitting}
        className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 disabled:opacity-60"
      >
        <Send aria-hidden="true" className="size-4" />
        {submitting ? m.common.states.saving : m.moderation.submitReport}
      </button>
    </form>
  );
}
