"use client";

import { CheckCircle2, Mail, Send } from "lucide-react";
import Link from "next/link";
import { FormEvent, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import type { DataMode } from "@/modules/demo/store";

export function SignInForm({
  locale,
  dataMode,
  next,
}: {
  locale: Locale;
  dataMode: DataMode;
  next?: string;
}) {
  const m = getMessages(locale);
  const [email, setEmail] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [agreementsAccepted, setAgreementsAccepted] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState("");
  const [errorTarget, setErrorTarget] = useState<
    "email" | "consent" | "form" | null
  >(null);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError(m.common.validation.invalidEmail);
      setErrorTarget("email");
      return;
    }
    if (!ageConfirmed || !agreementsAccepted) {
      setError(m.auth.consentRequired);
      setErrorTarget("consent");
      return;
    }
    setError("");
    setErrorTarget(null);
    try {
      const response = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          locale,
          next,
          ageConfirmed,
          agreementsAccepted,
        }),
      });
      if (!response.ok) {
        setError(
          response.status === 429
            ? "Too many links were requested. Wait a moment and try again."
            : m.auth.genericError,
        );
        setErrorTarget("form");
        return;
      }
      setSent(true);
    } catch {
      setError(m.common.states.offline);
      setErrorTarget("form");
    }
  }

  if (sent) {
    return (
      <div className="text-center" aria-live="polite">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-brand-soft text-brand">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">{m.auth.checkEmailTitle}</h1>
        <p className="mt-3 text-pretty leading-7 text-muted">{m.auth.checkEmailDescription}</p>
        <p className="mt-3 break-all rounded-xl bg-surface-strong px-3 py-2 text-sm font-semibold text-ink">{email}</p>
        <button type="button" onClick={() => setSent(false)} className="mt-5 min-h-11 rounded-xl px-4 font-bold text-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand">
          {m.auth.resendLink}
        </button>
        {dataMode === "fixture" && (
          <div className="mt-5 border-t border-line pt-5">
            <Link href={localizedPath(locale, "/onboarding")} className="inline-flex min-h-12 items-center justify-center rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
              {m.common.actions.continue}
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <span className="grid size-12 place-items-center rounded-2xl bg-brand-soft text-brand">
        <Mail aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">{m.auth.signInTitle}</h1>
      <p className="mt-2 text-pretty leading-7 text-muted">{m.auth.signInDescription}</p>
      <label htmlFor="email" className="mt-7 grid gap-2 text-sm font-bold">
        {m.auth.emailLabel}
        <input id="email" type="email" autoComplete="email" inputMode="email" value={email} onChange={(event) => { setEmail(event.target.value); setError(""); setErrorTarget(null); }} placeholder={m.auth.emailPlaceholder} aria-invalid={errorTarget === "email"} aria-describedby={errorTarget === "email" ? "sign-in-error" : undefined} className="min-h-12 rounded-xl border border-strong bg-canvas px-3 outline-none focus:border-brand focus:ring-3 focus:ring-brand/18" />
      </label>
      <fieldset
        aria-invalid={errorTarget === "consent"}
        aria-describedby={errorTarget === "consent" ? "sign-in-error" : undefined}
        className="mt-5 grid gap-3 rounded-2xl border border-line bg-canvas p-4"
      >
        <legend className="sr-only">{m.auth.consentRequired}</legend>
        <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold leading-6">
          <input
            type="checkbox"
            checked={ageConfirmed}
            onChange={(event) => {
              setAgeConfirmed(event.target.checked);
              setError("");
              setErrorTarget(null);
            }}
            aria-invalid={errorTarget === "consent"}
            className="mt-1 size-4 shrink-0 accent-brand"
          />
          <span>{m.auth.ageConsent}</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 text-sm font-semibold leading-6">
          <input
            type="checkbox"
            checked={agreementsAccepted}
            onChange={(event) => {
              setAgreementsAccepted(event.target.checked);
              setError("");
              setErrorTarget(null);
            }}
            aria-invalid={errorTarget === "consent"}
            className="mt-1 size-4 shrink-0 accent-brand"
          />
          <span>
            {m.auth.termsConsent}{" "}
            <Link
              href={localizedPath(locale, "/terms")}
              className="font-bold text-brand underline underline-offset-3"
            >
              {m.legal.terms}
            </Link>{" "}
            ·{" "}
            <Link
              href={localizedPath(locale, "/privacy")}
              className="font-bold text-brand underline underline-offset-3"
            >
              {m.legal.privacy}
            </Link>
          </span>
        </label>
      </fieldset>
      {error && <p id="sign-in-error" className="mt-2 text-sm font-semibold text-danger" role="alert">{error}</p>}
      <button type="submit" className="mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-brand px-5 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <Send aria-hidden="true" className="size-4" />
        {m.auth.sendLink}
      </button>
    </form>
  );
}
