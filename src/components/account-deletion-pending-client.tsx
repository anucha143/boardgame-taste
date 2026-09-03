"use client";

import { LoaderCircle, LogOut, RotateCcw, ShieldCheck } from "lucide-react";
import { useEffect, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { getAccountDeletionMessages } from "@/i18n/messages/account-deletion";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { createClient } from "@/lib/supabase/client";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";

type AccountStatus = {
  accountStatus: string;
  onboardingCompletedAt: string | null;
  deletion: {
    requestId: string;
    status: string;
    purgeAfter: string;
    canRestore: boolean;
    mode?: "scheduled" | "permanent";
  } | null;
};

type RecoveryResponse = {
  recovery?: {
    accountStatus?: string;
    onboardingCompletedAt?: string | null;
  };
  error?: { code?: string };
};

function recoveryAuthUrl(locale: Locale, page: "sign-in" | "mfa") {
  const target = new URL(
    localizedPath(locale, `/auth/${page}`),
    window.location.origin,
  );
  target.searchParams.set(
    "next",
    `${localizedPath(locale, "/settings")}?section=account&deletion=pending`,
  );
  return target;
}

function memberDestination(
  locale: Locale,
  onboardingCompletedAt: string | null | undefined,
) {
  return localizedPath(locale, onboardingCompletedAt ? "/home" : "/onboarding");
}

export function AccountDeletionPendingClient({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const deletionMessages = getAccountDeletionMessages(locale);
  const [status, setStatus] = useState<AccountStatus | null>(null);
  const [loading, setLoading] = useState(true);
  const [restoring, setRestoring] = useState(false);
  const [error, setError] = useState("");
  const canRestore = status?.deletion?.canRestore === true;
  const permanent = status?.deletion?.mode === "permanent";

  useEffect(() => {
    let active = true;

    async function load() {
      const supabase = createClient();
      const user = await supabase.auth.getUser();
      if (user.error || !user.data.user) {
        window.location.replace(recoveryAuthUrl(locale, "sign-in"));
        return;
      }

      const assurance = await getFreshAuthenticatorAssurance(supabase.auth);
      if (requiresMfa(assurance)) {
        window.location.replace(recoveryAuthUrl(locale, "mfa"));
        return;
      }

      const response = await edgeApiFetch("/api/me/account", {
        cache: "no-store",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as AccountStatus | null;
      if (!response.ok || !payload) {
        throw new Error("ACCOUNT_STATUS_UNAVAILABLE");
      }
      if (payload.accountStatus === "active") {
        window.location.replace(
          memberDestination(locale, payload.onboardingCompletedAt),
        );
        return;
      }
      if (payload.accountStatus !== "deleting" || !payload.deletion) {
        throw new Error("ACCOUNT_NOT_RECOVERABLE");
      }
      if (active) {
        setStatus(payload);
        // The database clock is authoritative for the deadline. Missing or
        // malformed workflow data must fail closed.
        if (
          payload.deletion.canRestore !== true &&
          payload.deletion.mode !== "permanent"
        ) {
          setError(deletionMessages.restoreAccountError);
        }
      }
    }

    void load()
      .catch(() => {
        if (active) setError(deletionMessages.deletionStatusError);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [
    locale,
    deletionMessages.deletionStatusError,
    deletionMessages.restoreAccountError,
  ]);

  async function restoreAccount() {
    setRestoring(true);
    setError("");
    try {
      const response = await edgeApiFetch("/api/me/account", {
        method: "POST",
      });
      const payload = (await response
        .json()
        .catch(() => null)) as RecoveryResponse | null;
      if (response.status === 401) {
        // A session can expire while this screen is open. Re-check identity so
        // an anonymous user returns to sign-in instead of a dead-end MFA page.
        const user = await createClient()
          .auth.getUser()
          .catch(() => null);
        window.location.replace(
          recoveryAuthUrl(
            locale,
            !user || user.error || !user.data.user ? "sign-in" : "mfa",
          ),
        );
        return;
      }
      if (!response.ok || payload?.recovery?.accountStatus !== "active") {
        throw new Error(payload?.error?.code ?? "RESTORE_FAILED");
      }
      window.location.replace(
        memberDestination(
          locale,
          payload.recovery.onboardingCompletedAt ?? null,
        ),
      );
    } catch {
      setError(deletionMessages.restoreAccountError);
      setRestoring(false);
    }
  }

  async function signOut() {
    await createClient()
      .auth.signOut()
      .catch(() => undefined);
    window.location.replace(localizedPath(locale));
  }

  async function retryDeletion() {
    setRestoring(true);
    setError("");
    try {
      const response = await edgeApiFetch("/api/me/account", {
        method: "DELETE",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({
          mode: "retry-permanent",
          requestId: status?.deletion?.requestId,
        }),
      });
      const payload = (await response.json().catch(() => null)) as {
        status?: string;
      } | null;
      if (response.status !== 200 || payload?.status !== "deleted")
        throw new Error("pending");
      await signOut();
    } catch {
      setError(deletionMessages.permanentDeletionError);
      setRestoring(false);
    }
  }

  const deadline = status?.deletion?.purgeAfter
    ? new Intl.DateTimeFormat(locale, {
        dateStyle: "long",
        timeStyle: "short",
      }).format(new Date(status.deletion.purgeAfter))
    : null;
  return (
    <main
      id="main-content"
      className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16"
    >
      <section className="border-line bg-surface shadow-card rounded-[2rem] border p-6 sm:p-9">
        <span className="bg-warning-soft text-warning-ink grid size-12 place-items-center rounded-2xl">
          <ShieldCheck aria-hidden="true" className="size-6" />
        </span>
        <h1 className="mt-5 text-3xl font-black tracking-[-0.045em] sm:text-4xl">
          {permanent
            ? deletionMessages.permanentPendingTitle
            : deletionMessages.deletionPendingTitle}
        </h1>
        <p className="text-muted mt-3 leading-7">
          {permanent
            ? deletionMessages.permanentPendingDescription
            : deletionMessages.deletionPendingDescription}
        </p>

        {loading && (
          <p
            role="status"
            className="text-muted mt-6 inline-flex items-center gap-2 font-semibold"
          >
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            {messages.common.states.loading}
          </p>
        )}

        {deadline && !permanent && (
          <div className="bg-warning-soft text-warning-ink mt-6 rounded-2xl p-4 leading-7">
            {deletionMessages.deletionPendingDeadline.replace(
              "{date}",
              deadline,
            )}
          </div>
        )}

        {status && !permanent && (
          <p className="text-muted mt-4 text-sm leading-6">
            {deletionMessages.deletionPendingPrivacy}
          </p>
        )}

        {error && (
          <p
            role="alert"
            className="bg-danger-soft text-danger mt-5 rounded-2xl p-4 text-sm leading-6 font-semibold"
          >
            {error}
          </p>
        )}

        <div className="mt-7 grid gap-3 sm:grid-cols-2">
          <button
            type="button"
            disabled={(!canRestore && !permanent) || restoring}
            onClick={() =>
              void (permanent ? retryDeletion() : restoreAccount())
            }
            className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-12 items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-not-allowed disabled:opacity-60"
          >
            {restoring ? (
              <LoaderCircle
                aria-hidden="true"
                className="size-4 animate-spin motion-reduce:animate-none"
              />
            ) : (
              <RotateCcw aria-hidden="true" className="size-4" />
            )}
            {permanent
              ? restoring
                ? messages.common.states.saving
                : deletionMessages.retryPermanentDeletion
              : restoring
                ? deletionMessages.restoringAccount
                : deletionMessages.restoreAccount}
          </button>
          <button
            type="button"
            disabled={restoring}
            onClick={() => void signOut()}
            className="border-strong text-ink hover:bg-surface-strong focus-visible:outline-brand inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border px-5 font-bold focus-visible:outline-3 disabled:opacity-60"
          >
            <LogOut aria-hidden="true" className="size-4" />
            {messages.navigation.signOut}
          </button>
        </div>
      </section>
    </main>
  );
}
