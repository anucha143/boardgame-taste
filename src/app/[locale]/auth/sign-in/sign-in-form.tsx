"use client";

import {
  CheckCircle2,
  LoaderCircle,
  LogIn,
  Mail,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { FormEvent, useEffect, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import type { DataMode } from "@/modules/demo/store";

type AuthIntent = "sign-in" | "sign-up";

function authHref(locale: Locale, path: string, next?: string) {
  const base = localizedPath(locale, path);
  return next ? `${base}?next=${encodeURIComponent(next)}` : base;
}

export function EmailAuthForm({
  locale,
  dataMode,
  intent,
  next,
  initialError,
}: {
  locale: Locale;
  dataMode: DataMode;
  intent: AuthIntent;
  next?: string;
  initialError?: string;
}) {
  const m = getMessages(locale);
  const signingUp = intent === "sign-up";
  const [email, setEmail] = useState("");
  const [agreementsAccepted, setAgreementsAccepted] = useState(false);
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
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

  async function requestEmail() {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError(m.common.validation.invalidEmail);
      setErrorTarget("email");
      return;
    }
    if (signingUp && !agreementsAccepted) {
      setError(m.auth.consentRequired);
      setErrorTarget("consent");
      return;
    }

    setSending(true);
    setError("");
    setErrorTarget(null);
    try {
      const response = await fetch("/api/auth/magic-link", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          email,
          locale,
          intent,
          next,
          ...(signingUp ? { agreementsAccepted } : {}),
        }),
      });
      if (!response.ok) {
        setError(
          response.status === 429 ? m.auth.rateLimited : m.auth.genericError,
        );
        setErrorTarget("form");
        return;
      }
      setSent(true);
      setResendSeconds(60);
    } catch {
      setError(m.common.states.offline);
      setErrorTarget("form");
    } finally {
      setSending(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void requestEmail();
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
          {signingUp
            ? m.auth.checkEmailSignUpDescription
            : m.auth.checkEmailSignInDescription}
        </p>
        <p className="bg-surface-strong text-ink mt-3 rounded-xl px-3 py-2 text-sm font-semibold break-all">
          {email}
        </p>
        <p className="text-muted mt-4 text-sm leading-6">
          {m.auth.emailLinkGuidance}
        </p>
        {error && (
          <p
            className="bg-danger-soft text-danger mt-4 rounded-xl px-3 py-2 text-sm font-semibold"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="mt-5 grid gap-2">
          <button
            type="button"
            disabled={sending || resendSeconds > 0}
            onClick={() => void requestEmail()}
            className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {sending && (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            )}
            {resendSeconds > 0
              ? m.auth.resendCountdown.replace(
                  "{seconds}",
                  String(resendSeconds),
                )
              : m.auth.resendLink}
          </button>
          <button
            type="button"
            onClick={() => {
              setSent(false);
              setError("");
              setErrorTarget(null);
            }}
            className="text-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl px-4 font-bold focus-visible:outline-3"
          >
            {m.auth.useDifferentEmail}
          </button>
        </div>
        {dataMode === "fixture" && (
          <div className="border-line mt-5 border-t pt-5">
            <Link
              href={
                (signingUp
                  ? localizedPath(locale, "/onboarding")
                  : (next ?? localizedPath(locale, "/home"))) as never
              }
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
        {signingUp ? (
          <UserPlus aria-hidden="true" className="size-6" />
        ) : (
          <Mail aria-hidden="true" className="size-6" />
        )}
      </span>
      <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
        {signingUp ? m.auth.signUpTitle : m.auth.signInTitle}
      </h1>
      <p className="text-muted mt-2 leading-7 text-pretty">
        {signingUp ? m.auth.signUpDescription : m.auth.signInDescription}
      </p>
      <label
        htmlFor={`${intent}-email`}
        className="mt-7 grid gap-2 text-sm font-bold"
      >
        {m.auth.emailLabel}
        <input
          id={`${intent}-email`}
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
            errorTarget === "email" ? `${intent}-error` : undefined
          }
          className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 rounded-xl border px-3 outline-none focus:ring-3"
        />
      </label>

      {signingUp && (
        <fieldset
          aria-invalid={errorTarget === "consent"}
          aria-describedby={
            errorTarget === "consent" ? `${intent}-error` : undefined
          }
          className="border-line bg-canvas mt-5 rounded-2xl border p-4"
        >
          <legend className="sr-only">{m.auth.consentRequired}</legend>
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
      )}

      {error && (
        <p
          id={`${intent}-error`}
          className="text-danger mt-2 text-sm font-semibold"
          role="alert"
        >
          {error}
        </p>
      )}
      <button
        type="submit"
        disabled={sending}
        className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-70"
      >
        {sending ? (
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
        ) : signingUp ? (
          <UserPlus aria-hidden="true" className="size-4" />
        ) : (
          <LogIn aria-hidden="true" className="size-4" />
        )}
        {sending
          ? m.auth.sendingLink
          : signingUp
            ? m.auth.sendSignUpLink
            : m.auth.sendSignInLink}
      </button>

      <p className="text-muted mt-5 text-center text-sm leading-6">
        {signingUp ? m.auth.alreadyRegistered : m.auth.newHere}{" "}
        <Link
          href={
            authHref(
              locale,
              signingUp ? "/auth/sign-in" : "/auth/sign-up",
              next,
            ) as never
          }
          className="text-brand font-bold underline underline-offset-3"
        >
          {signingUp ? m.navigation.signIn : m.navigation.signUp}
        </Link>
      </p>
    </form>
  );
}

export const SignInForm = EmailAuthForm;
