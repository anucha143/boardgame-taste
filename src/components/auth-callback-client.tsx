"use client";

import { LoaderCircle } from "lucide-react";
import { useEffect, useState } from "react";

import { AuthLayout } from "@/components/auth-layout";
import { getMessages, localizedPath, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { createClient } from "@/lib/supabase/client";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";
import {
  authStatusCallbackPath,
  safeAuthNext,
  type OAuthProvider,
} from "@/modules/auth/redirects";

type CallbackProfile = {
  accountStatus: string;
  onboardingCompletedAt: string | null;
};

const oauthProviders = new Set<OAuthProvider>(["google", "facebook", "x"]);

function callbackFailureUrl(
  locale: Locale,
  query: URLSearchParams,
  error: "consent_required" | "invalid_or_expired" | "oauth_failed",
) {
  const intent = query.get("intent") === "sign-up" ? "sign-up" : "sign-in";
  const target = new URL(
    localizedPath(locale, `/auth/${intent}`),
    window.location.origin,
  );
  target.searchParams.set("error", error);
  const provider = query.get("provider");
  const next = safeAuthNext(locale, query.get("next"));
  if (provider) target.searchParams.set("provider", provider);
  if (next) target.searchParams.set("next", next);
  return target;
}

export function AuthCallbackClient({ locale }: { locale: Locale }) {
  const messages = getMessages(locale);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let active = true;

    async function complete() {
      const query = new URLSearchParams(window.location.search);
      const supabase = createClient();
      const provider = query.get("provider");
      const safeProvider =
        provider && oauthProviders.has(provider as OAuthProvider)
          ? (provider as OAuthProvider)
          : null;
      const next = safeAuthNext(locale, query.get("next"));
      const intent = query.get("intent") === "sign-up" ? "sign-up" : "sign-in";
      const verificationFailure = safeProvider
        ? "oauth_failed"
        : "invalid_or_expired";

      if (query.has("error")) {
        window.location.replace(
          callbackFailureUrl(locale, query, "oauth_failed"),
        );
        return;
      }

      let verificationError: unknown = null;
      if (query.get("password") === "1") {
        const current = await supabase.auth.getUser();
        verificationError = current.error ?? (current.data.user ? null : true);
      } else if (query.get("code")) {
        verificationError = (
          await supabase.auth.exchangeCodeForSession(query.get("code")!)
        ).error;
      } else if (query.get("token_hash") && query.get("type") === "email") {
        verificationError = (
          await supabase.auth.verifyOtp({
            token_hash: query.get("token_hash")!,
            type: "email",
          })
        ).error;
      } else {
        verificationError = true;
      }

      if (verificationError) {
        window.location.replace(
          callbackFailureUrl(locale, query, verificationFailure),
        );
        return;
      }

      const assurance = await getFreshAuthenticatorAssurance(supabase.auth);
      if (requiresMfa(assurance)) {
        const statusCallback = authStatusCallbackPath({
          origin: window.location.origin,
          locale,
          intent,
          next,
          ...(safeProvider ? { provider: safeProvider } : {}),
          ...(query.get("consent") ? { consent: query.get("consent")! } : {}),
        });
        const mfa = new URL(
          localizedPath(locale, "/auth/mfa"),
          window.location.origin,
        );
        mfa.searchParams.set("next", statusCallback);
        window.location.replace(mfa);
        return;
      }

      let profile: CallbackProfile | null = null;
      if (safeProvider) {
        const session = await supabase.auth.getSession();
        const accessToken = session.data.session?.access_token;
        if (!accessToken) {
          window.location.replace(
            callbackFailureUrl(locale, query, verificationFailure),
          );
          return;
        }
        const activation = await fetch("/api/auth/oauth-activate", {
          method: "POST",
          headers: {
            authorization: `Bearer ${accessToken}`,
            "content-type": "application/json",
          },
          body: JSON.stringify({
            provider: safeProvider,
            intent,
            consent: query.get("consent"),
          }),
        });
        const payload = (await activation.json().catch(() => null)) as {
          code?: string;
          profile?: CallbackProfile;
        } | null;
        if (!activation.ok || !payload?.profile) {
          await supabase.auth.signOut();
          window.location.replace(
            callbackFailureUrl(
              locale,
              query,
              payload?.code === "AUTH_CONSENT_REQUIRED"
                ? "consent_required"
                : "oauth_failed",
            ),
          );
          return;
        }
        profile = payload.profile;
      } else {
        const result = await edgeApiFetch("/api/me/account", {
          cache: "no-store",
        });
        const payload = (await result.json().catch(() => null)) as {
          accountStatus?: unknown;
          onboardingCompletedAt?: unknown;
        } | null;
        if (!result.ok || typeof payload?.accountStatus !== "string") {
          await supabase.auth.signOut();
          window.location.replace(
            callbackFailureUrl(locale, query, verificationFailure),
          );
          return;
        }
        profile = {
          accountStatus: payload.accountStatus,
          onboardingCompletedAt:
            typeof payload.onboardingCompletedAt === "string"
              ? payload.onboardingCompletedAt
              : null,
        };
      }

      if (profile.accountStatus === "deleting") {
        const deletion = new URL(
          localizedPath(locale, "/settings"),
          window.location.origin,
        );
        deletion.searchParams.set("section", "account");
        deletion.searchParams.set("deletion", "pending");
        window.location.replace(deletion);
        return;
      }
      if (profile.accountStatus !== "active") {
        await supabase.auth.signOut();
        window.location.replace(
          callbackFailureUrl(locale, query, verificationFailure),
        );
        return;
      }

      const destination = profile.onboardingCompletedAt
        ? (next ?? localizedPath(locale, "/home"))
        : localizedPath(locale, "/onboarding");
      window.location.replace(destination);
    }

    void complete().catch(() => {
      if (active) setFailed(true);
    });
    return () => {
      active = false;
    };
  }, [locale]);

  return (
    <AuthLayout locale={locale}>
      <div aria-live="polite">
        {failed ? (
          <p className="text-danger font-semibold" role="alert">
            {messages.common.states.error}
          </p>
        ) : (
          <p
            className="text-muted inline-flex items-center gap-2"
            role="status"
          >
            <LoaderCircle
              aria-hidden="true"
              className="size-4 animate-spin motion-reduce:animate-none"
            />
            {messages.common.states.loading}
          </p>
        )}
      </div>
    </AuthLayout>
  );
}
