"use client";

import {
  AtSign,
  CheckCircle2,
  Globe2,
  KeyRound,
  LoaderCircle,
  LogIn,
  MessageCircle,
  UserPlus,
} from "lucide-react";
import Link from "next/link";
import { type FormEvent, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { createClient } from "@/lib/supabase/client";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/modules/auth/consent";
import { isValidPassword, PASSWORD_MIN_LENGTH } from "@/modules/auth/password";
import {
  authCallbackUrl,
  type AuthIntent,
  type OAuthProvider,
} from "@/modules/auth/redirects";
import type { DataMode } from "@/modules/demo/store";

type ErrorTarget =
  "email" | "password" | "password-confirmation" | "consent" | "form" | null;

type OAuthConsentResponse = {
  ticket?: string;
};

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
  const [password, setPassword] = useState("");
  const [passwordConfirmation, setPasswordConfirmation] = useState("");
  const [agreementsAccepted, setAgreementsAccepted] = useState(false);
  const [emailConfirmationPending, setEmailConfirmationPending] =
    useState(false);
  const [resendingConfirmation, setResendingConfirmation] = useState(false);
  const [resendMessage, setResendMessage] = useState("");
  const [sending, setSending] = useState(false);
  const [busyProvider, setBusyProvider] = useState<OAuthProvider | null>(null);
  const [error, setError] = useState(initialError ?? "");
  const [errorTarget, setErrorTarget] = useState<ErrorTarget>(
    initialError ? "form" : null,
  );

  function clearError() {
    setError("");
    setErrorTarget(null);
  }

  function validateEmailAndConsent() {
    if (!/^\S+@\S+\.\S+$/.test(email)) {
      setError(m.common.validation.invalidEmail);
      setErrorTarget("email");
      return false;
    }
    if (signingUp && !agreementsAccepted) {
      setError(m.auth.consentRequired);
      setErrorTarget("consent");
      return false;
    }
    return true;
  }

  function fixtureDestination() {
    return signingUp
      ? localizedPath(locale, "/onboarding")
      : (next ?? localizedPath(locale, "/home"));
  }

  function callbackUrl(options?: {
    passwordSession?: boolean;
    provider?: OAuthProvider;
    consent?: string;
  }) {
    return authCallbackUrl({
      origin: window.location.origin,
      locale,
      intent,
      next,
      ...options,
    });
  }

  async function requestPassword() {
    if (!validateEmailAndConsent()) return;
    if (!isValidPassword(password)) {
      setError(m.auth.invalidPassword);
      setErrorTarget("password");
      return;
    }
    if (signingUp && password !== passwordConfirmation) {
      setError(m.auth.passwordMismatch);
      setErrorTarget("password-confirmation");
      return;
    }

    setSending(true);
    clearError();
    try {
      if (dataMode === "fixture") {
        window.location.assign(fixtureDestination());
        return;
      }

      const supabase = createClient();
      if (!signingUp) {
        const result = await supabase.auth.signInWithPassword({
          email,
          password,
        });
        if (result.error || !result.data.session) {
          setError(m.auth.invalidCredentials);
          setErrorTarget("form");
          return;
        }
        window.location.assign(callbackUrl({ passwordSession: true }));
        return;
      }

      const result = await supabase.auth.signUp({
        email,
        password,
        options: {
          emailRedirectTo: callbackUrl(),
          data: {
            terms_version: TERMS_VERSION,
            privacy_version: PRIVACY_VERSION,
            consented_at: new Date().toISOString(),
          },
        },
      });
      if (result.error || !result.data.user) {
        setError(m.auth.passwordSignUpError);
        setErrorTarget("form");
        return;
      }
      if (!result.data.session) {
        setEmailConfirmationPending(true);
        return;
      }
      window.location.assign(callbackUrl({ passwordSession: true }));
    } catch {
      setError(m.common.states.offline);
      setErrorTarget("form");
    } finally {
      setSending(false);
    }
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    void requestPassword();
  }

  async function resendConfirmation() {
    setResendingConfirmation(true);
    setError("");
    setResendMessage("");
    try {
      if (dataMode === "fixture") {
        setResendMessage(m.auth.confirmationResent);
        return;
      }
      const result = await createClient().auth.resend({
        type: "signup",
        email,
        options: { emailRedirectTo: callbackUrl() },
      });
      if (result.error) {
        setError(m.auth.confirmationResendError);
        return;
      }
      setResendMessage(m.auth.confirmationResent);
    } catch {
      setError(m.common.states.offline);
    } finally {
      setResendingConfirmation(false);
    }
  }

  async function startOAuth(provider: OAuthProvider) {
    if (signingUp && !agreementsAccepted) {
      setError(m.auth.consentRequired);
      setErrorTarget("consent");
      return;
    }

    setBusyProvider(provider);
    clearError();
    try {
      if (dataMode === "fixture") {
        window.location.assign(fixtureDestination());
        return;
      }

      let consent: string | undefined;
      if (signingUp) {
        const response = await fetch("/api/auth/oauth-consent", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ provider, agreementsAccepted }),
        });
        const payload = (await response
          .json()
          .catch(() => null)) as OAuthConsentResponse | null;
        if (!response.ok || !payload?.ticket) {
          setError(
            response.status === 429 ? m.auth.rateLimited : m.auth.oauthError,
          );
          setErrorTarget("form");
          return;
        }
        consent = payload.ticket;
      }

      const result = await createClient().auth.signInWithOAuth({
        provider,
        options: {
          redirectTo: callbackUrl({ provider, consent }),
          skipBrowserRedirect: true,
        },
      });
      if (result.error || !result.data.url) {
        setError(m.auth.oauthError);
        setErrorTarget("form");
        return;
      }
      window.location.assign(result.data.url);
    } catch {
      setError(m.common.states.offline);
      setErrorTarget("form");
    } finally {
      setBusyProvider(null);
    }
  }

  if (emailConfirmationPending) {
    return (
      <div className="text-center" aria-live="polite">
        <span className="bg-brand-soft text-brand mx-auto grid size-14 place-items-center rounded-full">
          <CheckCircle2 aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
          {m.auth.confirmEmailTitle}
        </h1>
        <p className="text-muted mt-3 leading-7 text-pretty">
          {m.auth.confirmEmailDescription}
        </p>
        <p className="bg-surface-strong text-ink mt-3 rounded-xl px-3 py-2 text-sm font-semibold break-all">
          {email}
        </p>
        <p className="text-muted mt-4 text-sm leading-6">
          {m.auth.emailConfirmationGuidance}
        </p>
        {resendMessage && (
          <p className="text-brand mt-4 text-sm leading-6" role="status">
            {resendMessage}
          </p>
        )}
        {error && (
          <p
            className="bg-danger-soft text-danger mt-4 rounded-xl px-3 py-2 text-sm font-semibold"
            role="alert"
          >
            {error}
          </p>
        )}
        <div className="mt-5 grid gap-2">
          {signingUp && (
            <Link
              href={authHref(locale, "/auth/sign-in", next) as never}
              className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-12 items-center justify-center rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
            >
              {m.auth.existingAccountRecovery}
            </Link>
          )}
          <button
            type="button"
            disabled={resendingConfirmation}
            onClick={() => void resendConfirmation()}
            className="border-strong text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:cursor-wait disabled:opacity-70"
          >
            {resendingConfirmation
              ? m.auth.resendingConfirmation
              : m.auth.resendConfirmation}
          </button>
          <button
            type="button"
            onClick={() => {
              setEmailConfirmationPending(false);
              clearError();
              setResendMessage("");
            }}
            className="text-brand hover:bg-brand-soft focus-visible:outline-brand min-h-11 rounded-xl px-4 font-bold focus-visible:outline-3"
          >
            {m.common.actions.back}
          </button>
          {dataMode === "fixture" && (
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
          )}
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate>
      <span className="bg-brand-soft text-brand grid size-12 place-items-center rounded-2xl">
        {signingUp ? (
          <UserPlus aria-hidden="true" className="size-6" />
        ) : (
          <KeyRound aria-hidden="true" className="size-6" />
        )}
      </span>
      <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
        {signingUp ? m.auth.signUpTitle : m.auth.signInTitle}
      </h1>
      <p className="text-muted mt-2 leading-7 text-pretty">
        {signingUp
          ? m.auth.passwordSignUpDescription
          : m.auth.passwordSignInDescription}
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
            clearError();
          }}
          placeholder={m.auth.emailPlaceholder}
          aria-invalid={errorTarget === "email"}
          aria-describedby={
            errorTarget === "email" ? `${intent}-error` : undefined
          }
          className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 rounded-xl border px-3 outline-none focus:ring-3"
        />
      </label>

      <label
        htmlFor={`${intent}-password`}
        className="mt-5 grid gap-2 text-sm font-bold"
      >
        {m.auth.passwordLabel}
        <input
          id={`${intent}-password`}
          type="password"
          autoComplete={signingUp ? "new-password" : "current-password"}
          value={password}
          onChange={(event) => {
            setPassword(event.target.value);
            clearError();
          }}
          aria-invalid={errorTarget === "password"}
          aria-describedby={
            [
              signingUp ? `${intent}-password-hint` : null,
              errorTarget === "password" ? `${intent}-error` : null,
            ]
              .filter(Boolean)
              .join(" ") || undefined
          }
          className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 rounded-xl border px-3 outline-none focus:ring-3"
        />
        {signingUp && (
          <span
            id={`${intent}-password-hint`}
            className="text-muted text-xs leading-5 font-semibold"
          >
            {m.auth.passwordHint.replace("{min}", String(PASSWORD_MIN_LENGTH))}
          </span>
        )}
      </label>

      {signingUp && (
        <>
          <label
            htmlFor={`${intent}-password-confirmation`}
            className="mt-4 grid gap-2 text-sm font-bold"
          >
            {m.auth.passwordConfirmationLabel}
            <input
              id={`${intent}-password-confirmation`}
              type="password"
              autoComplete="new-password"
              value={passwordConfirmation}
              onChange={(event) => {
                setPasswordConfirmation(event.target.value);
                clearError();
              }}
              aria-invalid={errorTarget === "password-confirmation"}
              aria-describedby={
                errorTarget === "password-confirmation"
                  ? `${intent}-error`
                  : undefined
              }
              className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 rounded-xl border px-3 outline-none focus:ring-3"
            />
          </label>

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
                  clearError();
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
        </>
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
        disabled={sending || busyProvider !== null}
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
          ? signingUp
            ? m.auth.creatingProfile
            : m.auth.signingIn
          : signingUp
            ? m.auth.createWithPassword
            : m.auth.signInWithPassword}
      </button>

      <div className="mt-7">
        <div className="text-muted flex items-center gap-3 text-xs font-black tracking-[0.12em] uppercase">
          <span className="bg-line h-px flex-1" />
          <span>{m.auth.oauthTitle}</span>
          <span className="bg-line h-px flex-1" />
        </div>
        <div className="mt-3 grid gap-2 sm:grid-cols-3">
          {(
            [
              { provider: "google", label: m.auth.google, icon: Globe2 },
              {
                provider: "facebook",
                label: m.auth.facebook,
                icon: MessageCircle,
              },
              { provider: "x", label: m.auth.x, icon: AtSign },
            ] as const
          ).map(({ provider, label, icon: Icon }) => (
            <button
              key={provider}
              type="button"
              disabled={sending || busyProvider !== null}
              onClick={() => void startOAuth(provider)}
              className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold focus-visible:outline-3 disabled:cursor-wait disabled:opacity-60"
            >
              {busyProvider === provider ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <Icon aria-hidden="true" className="size-4" />
              )}
              {label}
            </button>
          ))}
        </div>
      </div>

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
