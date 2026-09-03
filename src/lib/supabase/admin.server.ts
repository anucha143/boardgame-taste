import { createClient } from "@supabase/supabase-js";

import { assertServerOnly } from "@/modules/catalog/server-only-guard";
import type { Database } from "@/types/database.generated";

assertServerOnly("supabase/admin.server");

export function createAdminClient() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceRole = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceRole) return null;

  return createClient<Database>(url, serviceRole, {
    global: {
      fetch: (input, init) =>
        fetch(input, {
          ...init,
          signal: init?.signal ?? AbortSignal.timeout(20_000),
        }),
    },
    auth: {
      autoRefreshToken: false,
      persistSession: false,
      detectSessionInUrl: false,
    },
  });
}
