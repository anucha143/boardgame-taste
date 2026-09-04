"use client";

import { createBrowserClient } from "@supabase/ssr";

import type { Database } from "@/types/database.generated";

export function createClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;
  if (!url || !key) {
    throw new Error("Supabase browser client is not configured.");
  }
  return createBrowserClient<Database>(url, key, {
    isSingleton: true,
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: false,
      flowType: "pkce",
      experimental: {
        appendPkceFlowIdToRedirects: true,
      },
    },
  });
}
