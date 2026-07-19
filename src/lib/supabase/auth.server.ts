import { createClient, isServerSupabaseConfigured } from "./server";

export async function getAuthenticatedUser() {
  if (!isServerSupabaseConfigured()) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  return { supabase, user: data.user };
}

