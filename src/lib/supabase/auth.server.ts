import { createClient, isServerSupabaseConfigured } from "./server";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";

export async function getAuthenticatedUser() {
  if (!isServerSupabaseConfigured()) return null;
  const supabase = await createClient();
  if (!supabase) return null;
  const { data, error } = await supabase.auth.getUser();
  if (error || !data.user) return null;
  const assurance = await getFreshAuthenticatorAssurance(supabase.auth);
  if (requiresMfa(assurance)) return null;
  return { supabase, user: data.user };
}
