import { createServerClient, type CookieOptions } from "@supabase/ssr";
import type { NextRequest, NextResponse } from "next/server";
import { cookies } from "next/headers";

import type { Database } from "@/types/database.generated";

export function isServerSupabaseConfigured() {
  return Boolean(
    process.env.APP_DATA_MODE === "supabase" &&
    process.env.NEXT_PUBLIC_SUPABASE_URL &&
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY,
  );
}

export async function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const cookieStore = await cookies();
  return createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) =>
            cookieStore.set(name, value, options),
          );
        } catch {
          // A Server Component cannot write cookies. The middleware refreshes the
          // session before render, so this is expected for read-only calls.
        }
      },
    },
  });
}

type PendingCookie = {
  name: string;
  value: string;
  options: CookieOptions;
};

/**
 * Route handlers must copy Supabase's PKCE and session cookie mutations onto
 * the response they return. Relying on the ambient Next.js cookie store can
 * lose the code verifier when a new response is created after the auth call.
 */
export function createRouteClient(request: NextRequest) {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) return null;

  const pendingCookies = new Map<string, PendingCookie>();
  const pendingHeaders = new Map<string, string>();
  const client = createServerClient<Database>(url, key, {
    cookies: {
      getAll() {
        const merged = new Map(
          request.cookies.getAll().map(({ name, value }) => [name, value]),
        );
        pendingCookies.forEach(({ name, value }) => merged.set(name, value));
        return [...merged].map(([name, value]) => ({ name, value }));
      },
      setAll(cookiesToSet, headers) {
        cookiesToSet.forEach((cookie) =>
          pendingCookies.set(cookie.name, cookie),
        );
        Object.entries(headers).forEach(([name, value]) =>
          pendingHeaders.set(name, value),
        );
      },
    },
  });

  return {
    client,
    applyTo(response: NextResponse) {
      pendingCookies.forEach(({ name, value, options }) =>
        response.cookies.set(name, value, options),
      );
      pendingHeaders.forEach((value, name) =>
        response.headers.set(name, value),
      );
      return response;
    },
  };
}
