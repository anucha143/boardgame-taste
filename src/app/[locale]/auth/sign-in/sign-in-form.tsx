"use client";

import { CheckCircle2, ExternalLink, Mail, Send } from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import type { DataMode } from "@/modules/demo/store";

export function SignInForm({
  locale,
  dataMode,
  next,
  initialError,
}: {
  locale: Locale;
  dataMode: DataMode;
  next?: string;
  initialError?: string;
}) {
  const m = getMessages(locale);
  const [email, setEmail] = useState("");
  const [ageConfirmed, setAgeConfirmed] = useState(false);
  const [agreementsAccepted, setAgreementsAccepted] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState(initialError ?? "");
  const [resendSeconds, setResendSeconds] = useState(0);
  const [errorTarget, setErrorTarget] = useState<
    "email" | "consent" | "form" | null
  >(initialError ? "form" : null);

  useEffect(() => {
    if (resendSeconds <= 0) return;
    const timer = window.setInterval(
      () => setResendSeconds((current) => Math.max(0, current - 1)),
      1_000,
    );
    return () => window.clearInterval(timer);
  }, [resendSeconds]);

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
      setResendSeconds(60);
    } catch {
      setError(m.common.states.offline);
      setErrorTarget("form");
    }
  }

  if (sent) {
    return (
      <div className="text-center" aria-live="polite">
        <span className="bg-brand-soft text-brand mx-auto grid size-14 place-items-center rounded-full">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
          {m.auth.checkEmailTitle}
        </h1>
        <p className="text-muted mt-3 leading-7 text-pretty">
          {m.auth.checkEmailDescription}
        </p>
        <p className="bg-surface-strong text-ink mt-3 rounded-xl px-3 py-2 text-sm font-semibold break-all">
          {email}
        </p>
        <p className="text-muted mt-4 text-sm leading-6">
          First time here? The email may say “Confirm your email address.”
          Returning players will see a sign-in link. Open only the newest email;
          every link works once.
        </p>
        <div className="mt-5 grid gap-2">
          <Link
            href={(next ?? localizedPath(locale, "/home")) as never}
            className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
          >
            <ExternalLink aria-hidden="true" className="size-4" />I already
            opened the email
          </Link>
          <button
            type="button"
            onClick={() => setSent(false)}
            className="text-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl px-4 font-bold focus-visible:outline-3"
          >
            Use a different email
          </button>
          <button
            type="button"
            disabled={resendSeconds > 0}
            onClick={() => setSent(false)}
            className="text-muted hover:bg-surface-strong focus-visible:outline-brand min-h-11 rounded-xl px-4 text-sm font-bold focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {resendSeconds > 0
              ? `Send another link in ${resendSeconds}s`
              : m.auth.resendLink}
          </button>
        </div>
        {dataMode === "fixture" && (
          <div className="border-line mt-5 border-t pt-5">
            <Link
              href={localizedPath(locale, "/onboarding")}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-12 items-center justify-center rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              {m.common.actions.continue}
            </Link>
          </div>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <span className="bg-brand-soft text-brand grid size-12 place-items-center rounded-2xl">
        <Mail aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
        {m.auth.signInTitle}
      </h1>
      <p className="text-muted mt-2 leading-7 text-pretty">
        {m.auth.signInDescription}
      </p>
      <label htmlFor="email" className="mt-7 grid gap-2 text-sm font-bold">
        {m.auth.emailLabel}
        <input
          id="email"
          type="email"
          autoComplete="email"
          inputMode="email"
          value={email}
          onChange={(event) => {
            setEmail(event.target.value);
            setError("");
            setErrorTarget(null);
          }}
          placeholder={m.auth.emailPlaceholder}
          aria-invalid={errorTarget === "email"}
          aria-describedby={
            errorTarget === "email" ? "sign-in-error" : undefined
          }
          className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 rounded-xl border px-3 outline-none focus:ring-3"
        />
      </label>
      <fieldset
        aria-invalid={errorTarget === "consent"}
        aria-describedby={
          errorTarget === "consent" ? "sign-in-error" : undefined
        }
        className="border-line bg-canvas mt-5 grid gap-3 rounded-2xl border p-4"
      >
        <legend className="sr-only">{m.auth.consentRequired}</legend>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 font-semibold">
          <input
            type="checkbox"
            checked={ageConfirmed}
            onChange={(event) => {
              setAgeConfirmed(event.target.checked);
              setError("");
              setErrorTarget(null);
            }}
            aria-invalid={errorTarget === "consent"}
            className="accent-brand mt-1 size-4 shrink-0"
          />
          <span>{m.auth.ageConsent}</span>
        </label>
        <label className="flex cursor-pointer items-start gap-3 text-sm leading-6 font-semibold">
          <input
            type="checkbox"
            checked={agreementsAccepted}
            onChange={(event) => {
              setAgreementsAccepted(event.target.checked);
              setError("");
              setErrorTarget(null);
            }}
            aria-invalid={errorTarget === "consent"}
            className="accent-brand mt-1 size-4 shrink-0"
          />
          <span>
            {m.auth.termsConsent}{" "}
            <Link
              href={localizedPath(locale, "/terms")}
              className="text-brand font-bold underline underline-offset-3"
            >
              {m.legal.terms}
            </Link>{" "}
            ·{" "}
            <Link
              href={localizedPath(locale, "/privacy")}
              className="text-brand font-bold underline underline-offset-3"
            >
              {m.legal.privacy}
            </Link>
          </span>
        </label>
      </fieldset>
      {error && (
        <p
          id="sign-in-error"
          className="text-danger mt-2 text-sm font-semibold"
          role="alert"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
      >
        <Send aria-hidden="true" className="size-4" />
        {m.auth.sendLink}
      </button>
    </form>
  );
}
