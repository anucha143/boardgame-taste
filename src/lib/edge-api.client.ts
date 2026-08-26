"use client";

import { createClient } from "@/lib/supabase/client";

/** Attach the current Supabase token to a same-origin thin Worker request. */
export async function edgeApiFetch(
  input: RequestInfo | URL,
  init: RequestInit = {},
) {
  const session = await createClient().auth.getSession();
  const token = session.data.session?.access_token;
  const headers = new Headers(init.headers);
  if (token) headers.set("authorization", `Bearer ${token}`);
  return fetch(input, { ...init, headers });
}
