import type { Locale } from "@/i18n";

export type AuthIntent = "sign-in" | "sign-up";
export type OAuthProvider = "google" | "facebook" | "x";

export function safeAuthNext(locale: Locale, value: string | null | undefined) {
  return value?.startsWith(`/${locale}/`) && !value.startsWith("//")
    ? value
    : undefined;
}

export function authCallbackUrl({
  origin,
  locale,
  intent,
  next,
  passwordSession = false,
  provider,
  consent,
}: {
  origin: string;
  locale: Locale;
  intent: AuthIntent;
  next?: string;
  passwordSession?: boolean;
  provider?: OAuthProvider;
  consent?: string;
}) {
  const callback = new URL(`/${locale}/auth/callback`, origin);
  callback.searchParams.set("intent", intent);
  if (provider) callback.searchParams.set("provider", provider);
  if (consent) callback.searchParams.set("consent", consent);
  if (passwordSession) callback.searchParams.set("password", "1");
  const destination = safeAuthNext(locale, next);
  if (destination) callback.searchParams.set("next", destination);
  return callback.toString();
}
