"use client";

import { getMfaMessages } from "@/i18n/messages/mfa";

import {
  CheckCircle2,
  KeyRound,
  LoaderCircle,
  Plus,
  ShieldCheck,
  Smartphone,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { createClient } from "@/lib/supabase/client";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";

type TotpFactor = {
  id: string;
  status: "verified" | "unverified";
  friendly_name?: string;
  created_at: string;
};

type Enrollment = {
  id: string;
  qrCode: string;
  secret: string;
};

export function MfaSettings({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const mfaMessages = getMfaMessages(locale);
  const [factors, setFactors] = useState<TotpFactor[]>([]);
  const [enrollment, setEnrollment] = useState<Enrollment | null>(null);
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  async function refreshFactors() {
    const supabase = createClient();
    const result = await supabase.auth.mfa.listFactors();
    if (result.error) throw result.error;
    setFactors(result.data.totp as TotpFactor[]);
  }

  useEffect(() => {
    let active = true;
    const supabase = createClient();
    void supabase.auth.mfa
      .listFactors()
      .then((result) => {
        if (result.error) throw result.error;
        if (active) setFactors(result.data.totp as TotpFactor[]);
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
    // Messages are immutable for the single supported locale.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function startEnrollment() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const result = await supabase.auth.mfa.enroll({
        factorType: "totp",
        friendlyName: `Authenticator ${factors.length + 1}`,
      });
      if (result.error) throw result.error;
      setEnrollment({
        id: result.data.id,
        qrCode: result.data.totp.qr_code,
        secret: result.data.totp.secret,
      });
      setCode("");
    } catch {
      setError(mfaMessages.enrollError);
    } finally {
      setBusy(false);
    }
  }

  async function cancelEnrollment() {
    if (!enrollment) return;
    setBusy(true);
    setError("");
    try {
      const supabase = createClient();
      const result = await supabase.auth.mfa.unenroll({
        factorId: enrollment.id,
      });
      if (result.error) throw result.error;
      setEnrollment(null);
      setCode("");
      await refreshFactors();
    } catch {
      setError(mfaMessages.removeError);
    } finally {
      setBusy(false);
    }
  }

  async function verifyEnrollment() {
    if (!enrollment || code.length !== 6) {
      setError(mfaMessages.codeInvalid);
      return;
    }
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const challenge = await supabase.auth.mfa.challenge({
        factorId: enrollment.id,
      });
      if (challenge.error) throw challenge.error;
      const verification = await supabase.auth.mfa.verify({
        factorId: enrollment.id,
        challengeId: challenge.data.id,
        code,
      });
      if (verification.error) throw verification.error;
      setEnrollment(null);
      setCode("");
      setMessage(mfaMessages.enabled);
      await refreshFactors();
    } catch {
      setError(mfaMessages.codeInvalid);
    } finally {
      setBusy(false);
    }
  }

  async function removeFactor(factorId: string) {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const supabase = createClient();
      const assurance = await getFreshAuthenticatorAssurance(supabase.auth);
      if (requiresMfa(assurance)) {
        const next = localizedPath(locale, "/settings?section=account");
        window.location.assign(
          `${localizedPath(locale, "/auth/mfa")}?next=${encodeURIComponent(next)}`,
        );
        return;
      }
      const result = await supabase.auth.mfa.unenroll({ factorId });
      if (result.error) throw result.error;
      setMessage(mfaMessages.removed);
      await refreshFactors();
    } catch {
      setError(mfaMessages.removeError);
    } finally {
      setBusy(false);
    }
  }

  const verified = factors.filter((factor) => factor.status === "verified");

  return (
    <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
      <div className="flex items-start gap-3">
        <span className="bg-brand-soft text-brand grid size-11 shrink-0 place-items-center rounded-2xl">
          <ShieldCheck aria-hidden="true" className="size-5" />
        </span>
        <div>
          <h2 className="text-2xl font-black tracking-[-0.035em]">
            {mfaMessages.title}
          </h2>
          <p className="text-muted mt-1 leading-7">{mfaMessages.description}</p>
        </div>
      </div>

      {loading ? (
        <p
          role="status"
          className="text-muted mt-5 inline-flex items-center gap-2"
        >
          <LoaderCircle
            aria-hidden="true"
            className="size-4 animate-spin motion-reduce:animate-none"
          />
          {m.common.states.loading}
        </p>
      ) : (
        <>
          <div className="mt-5 grid gap-3">
            {verified.length === 0 ? (
              <div className="bg-canvas text-muted rounded-2xl p-4 text-sm leading-6">
                {mfaMessages.notEnabled}
              </div>
            ) : (
              verified.map((factor) => (
                <div
                  key={factor.id}
                  className="border-line bg-canvas flex flex-wrap items-center gap-3 rounded-2xl border p-4"
                >
                  <span className="bg-brand-soft text-brand grid size-10 place-items-center rounded-xl">
                    <Smartphone aria-hidden="true" className="size-5" />
                  </span>
                  <div className="min-w-0 flex-1">
                    <p className="font-black">
                      {factor.friendly_name || mfaMessages.authenticator}
                    </p>
                    <p className="text-brand mt-0.5 inline-flex items-center gap-1 text-xs font-bold">
                      <CheckCircle2 aria-hidden="true" className="size-3.5" />
                      {mfaMessages.verified}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void removeFactor(factor.id)}
                    className="text-danger hover:bg-danger-soft focus-visible:outline-danger inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3 disabled:opacity-60"
                  >
                    <Trash2 aria-hidden="true" className="size-4" />
                    {mfaMessages.remove}
                  </button>
                </div>
              ))
            )}
          </div>

          {enrollment ? (
            <div className="border-brand/25 bg-brand-soft mt-5 rounded-3xl border p-4 sm:p-5">
              <div className="flex items-start justify-between gap-3">
                <div>
                  <h3 className="font-black">{mfaMessages.scanTitle}</h3>
                  <p className="text-muted mt-1 text-sm leading-6">
                    {mfaMessages.scanDescription}
                  </p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  aria-label={m.common.actions.cancel}
                  onClick={() => void cancelEnrollment()}
                  className="hover:bg-surface focus-visible:outline-brand grid size-10 shrink-0 place-items-center rounded-xl focus-visible:outline-3 disabled:opacity-60"
                >
                  <X aria-hidden="true" className="size-5" />
                </button>
              </div>
              <div className="mt-4 grid gap-5 sm:grid-cols-[12rem_1fr] sm:items-start">
                <div className="border-line mx-auto overflow-hidden rounded-2xl border bg-white p-2 sm:mx-0">
                  {/* Supabase returns a data URL containing the enrollment QR. */}
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={enrollment.qrCode}
                    alt={mfaMessages.qrAlt}
                    width={176}
                    height={176}
                    className="size-44"
                  />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-bold">{mfaMessages.manualKey}</p>
                  <code className="bg-surface mt-2 block overflow-x-auto rounded-xl px-3 py-2 text-xs font-bold tracking-wider">
                    {enrollment.secret}
                  </code>
                  <label className="mt-4 grid gap-2 text-sm font-bold">
                    {mfaMessages.codeLabel}
                    <span className="relative">
                      <KeyRound
                        aria-hidden="true"
                        className="text-muted absolute top-1/2 left-3 size-4 -translate-y-1/2"
                      />
                      <input
                        type="text"
                        inputMode="numeric"
                        autoComplete="one-time-code"
                        pattern="[0-9]{6}"
                        maxLength={6}
                        value={code}
                        onChange={(event) =>
                          setCode(
                            event.target.value.replace(/\D/g, "").slice(0, 6),
                          )
                        }
                        className="border-strong bg-surface focus:border-brand focus:ring-brand/18 min-h-12 w-full rounded-xl border pr-3 pl-10 font-mono text-lg tracking-[0.3em] outline-none focus:ring-3"
                      />
                    </span>
                  </label>
                  <button
                    type="button"
                    disabled={busy || code.length !== 6}
                    onClick={() => void verifyEnrollment()}
                    className="bg-brand hover:bg-brand-hover focus-visible:outline-brand mt-3 inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
                  >
                    {busy && (
                      <LoaderCircle
                        aria-hidden="true"
                        className="size-4 animate-spin motion-reduce:animate-none"
                      />
                    )}
                    {mfaMessages.enable}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <button
              type="button"
              disabled={busy}
              onClick={() => void startEnrollment()}
              className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:opacity-60"
            >
              {busy ? (
                <LoaderCircle
                  aria-hidden="true"
                  className="size-4 animate-spin motion-reduce:animate-none"
                />
              ) : (
                <Plus aria-hidden="true" className="size-4" />
              )}
              {verified.length > 0 ? mfaMessages.addAnother : mfaMessages.setUp}
            </button>
          )}
        </>
      )}

      <div className="border-line bg-canvas mt-5 rounded-2xl border p-4">
        <h3 className="font-black">{mfaMessages.recoveryTitle}</h3>
        <p className="text-muted mt-1 text-sm leading-6">
          {mfaMessages.recoveryDescription}
        </p>
      </div>
      {message && (
        <p
          role="status"
          className="bg-brand-soft text-brand-ink mt-4 rounded-xl px-3 py-2 text-sm font-bold"
        >
          {message}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="bg-danger-soft text-danger mt-4 rounded-xl px-3 py-2 text-sm font-semibold"
        >
          {error}
        </p>
      )}
    </section>
  );
}
