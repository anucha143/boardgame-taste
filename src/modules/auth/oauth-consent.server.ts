import { createHmac, randomUUID, timingSafeEqual } from "node:crypto";

import { assertServerOnly } from "@/modules/catalog/server-only-guard";

import { PRIVACY_VERSION, TERMS_VERSION } from "./consent";

assertServerOnly("auth/oauth-consent.server");

export const OAUTH_PROVIDERS = ["google", "facebook", "x"] as const;
export type OAuthProvider = (typeof OAUTH_PROVIDERS)[number];

type OAuthConsentPayload = {
  acceptedAt: string;
  expiresAt: number;
  nonce: string;
  privacyVersion: string;
  provider: OAuthProvider;
  termsVersion: string;
  version: 1;
};

const TICKET_TTL_MS = 15 * 60 * 1_000;

function signingSecret() {
  const secret =
    process.env.RATE_LIMIT_SECRET ?? process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (secret) return secret;
  if (process.env.NODE_ENV !== "production") {
    return "boardgametaste-local-oauth-consent-secret";
  }
  throw new Error("OAuth consent signing secret is not configured.");
}

function signature(value: string) {
  return createHmac("sha256", signingSecret())
    .update(`boardgametaste-oauth-consent:v1:${value}`)
    .digest("base64url");
}

export function isOAuthProvider(value: string | null): value is OAuthProvider {
  return OAUTH_PROVIDERS.includes(value as OAuthProvider);
}

export function issueOAuthConsentTicket(
  provider: OAuthProvider,
  now = Date.now(),
) {
  const payload: OAuthConsentPayload = {
    version: 1,
    provider,
    termsVersion: TERMS_VERSION,
    privacyVersion: PRIVACY_VERSION,
    acceptedAt: new Date(now).toISOString(),
    expiresAt: now + TICKET_TTL_MS,
    nonce: randomUUID(),
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");
  return `${encoded}.${signature(encoded)}`;
}

export function verifyOAuthConsentTicket(
  ticket: string | null,
  provider: OAuthProvider,
  now = Date.now(),
): OAuthConsentPayload | null {
  if (!ticket || ticket.length > 2_000) return null;
  const [encoded, suppliedSignature, extra] = ticket.split(".");
  if (!encoded || !suppliedSignature || extra) return null;

  const expected = Buffer.from(signature(encoded));
  const supplied = Buffer.from(suppliedSignature);
  if (
    expected.length !== supplied.length ||
    !timingSafeEqual(expected, supplied)
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<OAuthConsentPayload>;
    if (
      payload.version !== 1 ||
      payload.provider !== provider ||
      payload.termsVersion !== TERMS_VERSION ||
      payload.privacyVersion !== PRIVACY_VERSION ||
      typeof payload.acceptedAt !== "string" ||
      typeof payload.expiresAt !== "number" ||
      typeof payload.nonce !== "string" ||
      payload.expiresAt <= now ||
      payload.expiresAt > now + TICKET_TTL_MS
    ) {
      return null;
    }
    return payload as OAuthConsentPayload;
  } catch {
    return null;
  }
}
