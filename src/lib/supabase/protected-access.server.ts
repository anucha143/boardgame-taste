import { redirect } from "next/navigation";

import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";

import { createClient, isServerSupabaseConfigured } from "./server";

export type ProtectedAccess =
  | { status: "fixture" }
  | { status: "signed-out" }
  | { status: "mfa-required" }
  | {
      status: "authorized";
      supabase: NonNullable<Awaited<ReturnType<typeof createClient>>>;
    };

/**
 * Validate a protected page independently from middleware. Authentication and
 * MFA errors never produce an authorized result.
 */
export async function getProtectedAccess(): Promise<ProtectedAccess> {
  if (process.env.APP_DATA_MODE !== "supabase") {
    return { status: "fixture" };
  }
  if (!isServerSupabaseConfigured()) {
    return { status: "signed-out" };
  }

  const supabase = await createClient();
  if (!supabase) return { status: "signed-out" };

  try {
    const claims = await supabase.auth.getClaims();
    if (claims.error || !claims.data?.claims?.sub) {
      return { status: "signed-out" };
    }
  } catch {
    return { status: "signed-out" };
  }

  try {
    const assurance = await getFreshAuthenticatorAssurance(supabase.auth);
    if (requiresMfa(assurance)) {
      return { status: "mfa-required" };
    }
  } catch {
    return { status: "mfa-required" };
  }

  return { status: "authorized", supabase };
}

function redirectPath(
  locale: string,
  target: "auth/sign-in" | "auth/mfa",
  nextPath: string,
): Parameters<typeof redirect>[0] {
  const params = new URLSearchParams({ next: nextPath });
  return `/${locale}/${target}?${params.toString()}` as Parameters<
    typeof redirect
  >[0];
}

export async function requireProtectedPage(
  locale: string,
  nextPath: string,
): Promise<Extract<ProtectedAccess, { status: "fixture" | "authorized" }>> {
  const access = await getProtectedAccess();
  if (access.status === "signed-out") {
    redirect(redirectPath(locale, "auth/sign-in", nextPath));
  }
  if (access.status === "mfa-required") {
    redirect(redirectPath(locale, "auth/mfa", nextPath));
  }
  return access;
}
