import { createAdminClient } from "@/lib/supabase/admin.server";

type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;

export async function purgeAccountIdentity(
  admin: AdminClient,
  userId: string,
): Promise<{ ok: true } | { ok: false; code: string }> {
  const profile = await admin
    .from("profiles")
    .select("avatar_path")
    .eq("user_id", userId)
    .maybeSingle();
  if (profile.error) return { ok: false, code: profile.error.code };

  if (profile.data?.avatar_path) {
    const avatar = await admin.storage
      .from("avatars")
      .remove([profile.data.avatar_path]);
    if (avatar.error) {
      return {
        ok: false,
        code: String(avatar.error.statusCode ?? "AVATAR_DELETE_FAILED"),
      };
    }
  }

  const purge = await admin.auth.admin.deleteUser(userId);
  if (purge.error) {
    return { ok: false, code: purge.error.code ?? "AUTH_DELETE_FAILED" };
  }
  return { ok: true };
}
