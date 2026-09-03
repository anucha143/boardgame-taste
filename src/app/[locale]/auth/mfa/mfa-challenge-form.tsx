"use client";

import { getMfaMessages } from "@/i18n/messages/mfa";

import { KeyRound, LoaderCircle, LogOut, ShieldCheck } from "lucide-react";
import { FormEvent, useEffect, useState } from "react";
import { useRouter } from "next/navigation";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { createClient } from "@/lib/supabase/client";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";

type VerifiedFactor = {
  id: string;
  friendly_name?: string;
  status: "verified" | "unverified";
};

export function MfaChallengeForm({
  locale,
  next,
}: {
  locale: Locale;
  next?: string;
}) {
  const m = getMessages(locale);
  const mfaMessages = getMfaMessages(locale);
  const router = useRouter();
  const [factors, setFactors] = useState<VerifiedFactor[]>([]);
  const [factorId, setFactorId] = useState("");
  const [code, setCode] = useState("");
  const [loading, setLoading] = useState(true);
  const [verifying, setVerifying] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void getFreshAuthenticatorAssurance(supabase.auth)
      .then(async (assurance) => {
        if (assurance.error) throw assurance.error;
        if (!requiresMfa(assurance)) {
          router.replace((next ?? localizedPath(locale, "/home")) as never);
          return;
        }
        if (!assurance.data) throw new Error("Assurance data is unavailable.");
        const assuranceData = assurance.data;
        if (
          assuranceData.currentLevel === "aal2" &&
          assuranceData.nextLevel === "aal1"
        ) {
          const refreshed = await supabase.auth.refreshSession();
          if (refreshed.error) throw refreshed.error;
          const refreshedAssurance = await getFreshAuthenticatorAssurance(
            supabase.auth,
          );
          if (requiresMfa(refreshedAssurance)) {
            throw new Error("Stale assurance level could not be refreshed.");
          }
          router.replace((next ?? localizedPath(locale, "/home")) as never);
          router.refresh();
          return;
        }
        if (
          assuranceData.currentLevel !== "aal1" ||
          assuranceData.nextLevel !== "aal2"
        ) {
          throw new Error("Invalid assurance state.");
        }
        const result = await supabase.auth.mfa.listFactors();
        if (result.error) throw result.error;
        const verified = (result.data.totp as VerifiedFactor[]).filter(
          (factor) => factor.status === "verified",
        );
        if (!active) return;
        setFactors(verified);
        setFactorId(verified[0]?.id ?? "");
        if (verified.length === 0) setError(mfaMessages.noFactor);
      })
      .catch(() => {
        if (active) setError(mfaMessages.loadError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [locale, mfaMessages.loadError, mfaMessages.noFactor, next, router]);

  async function verify(event: FormEvent) {
    event.preventDefault();
    if (!factorId || code.length !== 6) {
      setError(mfaMessages.codeInvalid);
      return;
    }
    setVerifying(true);
    setError("");
    try {
      const supabase = createClient();
      const challenge = await supabase.auth.mfa.challenge({ factorId });
      if (challenge.error) throw challenge.error;
      const result = await supabase.auth.mfa.verify({
        factorId,
        challengeId: challenge.data.id,
        code,
      });
      if (result.error) throw result.error;
      router.replace((next ?? localizedPath(locale, "/home")) as never);
      router.refresh();
    } catch {
      setError(mfaMessages.codeInvalid);
      setVerifying(false);
    }
  }

  async function signOut() {
    await createClient().auth.signOut();
    router.replace(localizedPath(locale, "/auth/sign-in"));
    router.refresh();
  }

  return (
    <form onSubmit={verify} noValidate>
      <span className="bg-brand-soft text-brand grid size-12 place-items-center rounded-2xl">
        <ShieldCheck aria-hidden="true" className="size-6" />
      </span>
      <h1 className="mt-5 text-3xl font-black tracking-[-0.045em]">
        {mfaMessages.challengeTitle}
      </h1>
      <p className="text-muted mt-2 leading-7">
        {mfaMessages.challengeDescription}
      </p>

      {loading ? (
        <p
          role="status"
          className="text-muted mt-6 inline-flex items-center gap-2"
        >
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          {m.common.states.loading}
        </p>
      ) : (
        <>
          {factors.length > 1 && (
            <label className="mt-6 grid gap-2 text-sm font-bold">
              {mfaMessages.authenticator}
              <select
                value={factorId}
                onChange={(event) => setFactorId(event.target.value)}
                className="border-strong bg-canvas focus:border-brand min-h-12 rounded-xl border px-3 outline-none"
              >
                {factors.map((factor, index) => (
                  <option key={factor.id} value={factor.id}>
                    {factor.friendly_name ||
                      `${mfaMessages.authenticator} ${index + 1}`}
                  </option>
                ))}
              </select>
            </label>
          )}
          <label className="mt-6 grid gap-2 text-sm font-bold">
            {mfaMessages.codeLabel}
            <span className="relative">
              <KeyRound
                aria-hidden="true"
                className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
              />
              <input
                autoFocus
                type="text"
                inputMode="numeric"
                autoComplete="one-time-code"
                pattern="[0-9]{6}"
                maxLength={6}
                value={code}
                onChange={(event) => {
                  setCode(event.target.value.replace(/\D/g, "").slice(0, 6));
                  setError("");
                }}
                aria-invalid={Boolean(error)}
                aria-describedby={error ? "mfa-error" : undefined}
                className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 min-h-12 w-full rounded-xl border pr-3 pl-10 font-mono text-lg tracking-[0.3em] outline-none focus:ring-3"
              />
            </span>
          </label>
          {error && (
            <p
              id="mfa-error"
              role="alert"
              className="text-danger mt-3 text-sm font-semibold"
            >
              {error}
            </p>
          )}
          <button
            type="submit"
            disabled={verifying || !factorId || code.length !== 6}
            className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-5 inline-flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {verifying && (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            )}
            {verifying ? mfaMessages.verifying : mfaMessages.verify}
          </button>
        </>
      )}
      <button
        type="button"
        onClick={() => void signOut()}
        className="text-muted hover:bg-surface-strong focus-visible:outline-brand mt-3 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-xl px-4 font-bold focus-visible:outline-3"
      >
        <LogOut aria-hidden="true" className="size-4" />
        {m.navigation.signOut}
      </button>
    </form>
  );
}
