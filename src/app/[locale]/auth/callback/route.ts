import { NextRequest, NextResponse } from "next/server";

import { isLocale } from "@/i18n";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { createRouteClient } from "@/lib/supabase/server";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";
import {
  isOAuthProvider,
  verifyOAuthConsentTicket,
} from "@/modules/auth/oauth-consent.server";
import { authStatusCallbackPath } from "@/modules/auth/redirects";

function safeDestination(
  locale: string,
  value: string | null,
): string | undefined {
  return value?.startsWith(`/${locale}/`) && !value.startsWith("//")
    ? value
    : undefined;
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ locale: string }> },
) {
  const { locale } = await params;
  const safeLocale = isLocale(locale) ? locale : "en";
  const query = request.nextUrl.searchParams;
  const intent = query.get("intent") === "sign-up" ? "sign-up" : "sign-in";
  const provider = query.get("provider");
  const code = query.get("code");
  const tokenHash = query.get("token_hash");
  const passwordSession = query.get("password") === "1";
  const safeNext = safeDestination(safeLocale, query.get("next"));
  const errorPage = new URL(
    `/${safeLocale}/auth/${intent}`,
    request.nextUrl.origin,
  );
  const routeClient = createRouteClient(request);

  if (!routeClient || query.has("error")) {
    errorPage.searchParams.set(
      "error",
      query.has("error") ? "oauth_failed" : "invalid_or_expired",
    );
    if (provider) errorPage.searchParams.set("provider", provider);
    if (safeNext) errorPage.searchParams.set("next", safeNext);
    return NextResponse.redirect(errorPage);
  }

  let verificationError: unknown = null;
  let verifiedUser: Awaited<
    ReturnType<typeof routeClient.client.auth.getUser>
  >["data"]["user"] = null;
  if (passwordSession) {
    const currentUser = await routeClient.client.auth.getUser();
    verifiedUser = currentUser.data.user;
    verificationError =
      currentUser.error ??
      (currentUser.data.user ? null : new Error("Missing auth session."));
  } else if (code) {
    verificationError = (
      await routeClient.client.auth.exchangeCodeForSession(code)
    ).error;
  } else if (tokenHash && query.get("type") === "email") {
    verificationError = (
      await routeClient.client.auth.verifyOtp({
        token_hash: tokenHash,
        type: "email",
      })
    ).error;
  } else {
    verificationError = new Error("Missing auth verifier.");
  }

  if (verificationError) {
    errorPage.searchParams.set(
      "error",
      provider ? "oauth_failed" : "invalid_or_expired",
    );
    if (provider) errorPage.searchParams.set("provider", provider);
    if (safeNext) errorPage.searchParams.set("next", safeNext);
    return routeClient.applyTo(NextResponse.redirect(errorPage));
  }

  // Check the freshly fetched factor list before reading any protected table.
  // Restrictive MFA RLS intentionally hides profiles from an enrolled AAL1
  // session, which would otherwise misroute an existing user to onboarding.
  const assurance = await getFreshAuthenticatorAssurance(
    routeClient.client.auth,
  );
  if (requiresMfa(assurance)) {
    const protectedDestination = authStatusCallbackPath({
      origin: request.nextUrl.origin,
      locale: safeLocale,
      intent,
      next: safeNext,
      ...(isOAuthProvider(provider) ? { provider } : {}),
      ...(query.get("consent") ? { consent: query.get("consent")! } : {}),
    });
    const mfaUrl = new URL(`/${safeLocale}/auth/mfa`, request.nextUrl.origin);
    mfaUrl.searchParams.set("next", protectedDestination);
    return routeClient.applyTo(NextResponse.redirect(mfaUrl));
  }

  const currentUser = verifiedUser
    ? { data: { user: verifiedUser }, error: null }
    : await routeClient.client.auth.getUser();
  if (currentUser.error || !currentUser.data.user) {
    errorPage.searchParams.set("error", "invalid_or_expired");
    return routeClient.applyTo(NextResponse.redirect(errorPage));
  }

  const admin = createAdminClient();
  if (provider && !admin) {
    await routeClient.client.auth.signOut();
    errorPage.searchParams.set("error", "oauth_failed");
    errorPage.searchParams.set("provider", provider);
    return routeClient.applyTo(NextResponse.redirect(errorPage));
  }
  let profile: {
    account_status: string;
    onboarding_completed_at: string | null;
  } | null = null;
  let profileError: unknown = null;
  if (admin) {
    const profileResult = await admin
      .from("profiles")
      .select("account_status, onboarding_completed_at")
      .eq("user_id", currentUser.data.user.id)
      .maybeSingle();
    profile = profileResult.data;
    profileError = profileResult.error;
  } else {
    const profileResult = await routeClient.client.rpc(
      "get_own_account_status",
    );
    const status = profileResult.data as {
      accountStatus?: unknown;
      onboardingCompletedAt?: unknown;
    } | null;
    profileError = profileResult.error;
    if (typeof status?.accountStatus === "string") {
      profile = {
        account_status: status.accountStatus,
        onboarding_completed_at:
          typeof status.onboardingCompletedAt === "string"
            ? status.onboardingCompletedAt
            : null,
      };
    }
  }
  if (profileError || !profile) {
    await routeClient.client.auth.signOut();
    errorPage.searchParams.set(
      "error",
      provider ? "oauth_failed" : "invalid_or_expired",
    );
    if (provider) errorPage.searchParams.set("provider", provider);
    return routeClient.applyTo(NextResponse.redirect(errorPage));
  }

  if (profile?.account_status === "pending_consent") {
    const consent =
      intent === "sign-up" && isOAuthProvider(provider)
        ? verifyOAuthConsentTicket(query.get("consent"), provider)
        : null;
    if (!consent || !admin) {
      await routeClient.client.auth.signOut();
      if (admin) await admin.auth.admin.deleteUser(currentUser.data.user.id);
      errorPage.searchParams.set("error", "consent_required");
      if (provider) errorPage.searchParams.set("provider", provider);
      return routeClient.applyTo(NextResponse.redirect(errorPage));
    }

    const activation = await admin.rpc("activate_oauth_signup", {
      p_user_id: currentUser.data.user.id,
      p_terms_version: consent.termsVersion,
      p_privacy_version: consent.privacyVersion,
    });
    if (activation.error || !activation.data) {
      await routeClient.client.auth.signOut();
      await admin.auth.admin.deleteUser(currentUser.data.user.id);
      errorPage.searchParams.set("error", "oauth_failed");
      if (provider) errorPage.searchParams.set("provider", provider);
      return routeClient.applyTo(NextResponse.redirect(errorPage));
    }
    profile = { ...profile, account_status: "active" };
  }

  if (profile?.account_status === "deleting") {
    const deletionUrl = new URL(
      `/${safeLocale}/settings`,
      request.nextUrl.origin,
    );
    deletionUrl.searchParams.set("section", "account");
    deletionUrl.searchParams.set("deletion", "pending");
    return routeClient.applyTo(NextResponse.redirect(deletionUrl));
  }
  if (profile && profile.account_status !== "active") {
    await routeClient.client.auth.signOut();
    errorPage.searchParams.set("error", "invalid_or_expired");
    return routeClient.applyTo(NextResponse.redirect(errorPage));
  }
  const destination = profile?.onboarding_completed_at
    ? (safeNext ?? `/${safeLocale}/home`)
    : `/${safeLocale}/onboarding`;
  const redirectUrl = new URL(destination, request.nextUrl.origin);

  return routeClient.applyTo(NextResponse.redirect(redirectUrl));
}
