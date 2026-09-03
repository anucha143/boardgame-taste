import { assertServerOnly } from "@/modules/catalog/server-only-guard";
import type { AdminRequest } from "./purge";

assertServerOnly("account/purge.server");

export const accountAdminRequest: AdminRequest = async (path, init = {}) => {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key) throw new Error("SUPABASE_UNAVAILABLE");
  const headers = new Headers(init.headers);
  headers.set("apikey", key);
  if (!key.startsWith("sb_secret_"))
    headers.set("authorization", `Bearer ${key}`);
  if (init.body) headers.set("content-type", "application/json");
  return fetch(new URL(path, url), {
    ...init,
    headers,
    cache: "no-store",
    signal: AbortSignal.timeout(20_000),
  });
};
