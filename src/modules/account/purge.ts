// Server/Worker only. Targets must come from verified Auth or a service-owned
// deletion job, never a request body. Storage objects must be deleted via its API.
export type AdminRequest = (
  path: string,
  init?: RequestInit,
) => Promise<Response>;

export function isPermanentConfirmation(
  value: unknown,
  authenticatedUserId: string,
): boolean {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const body = value as Record<string, unknown>;
  return (
    Object.keys(body).sort().join(",") === "accountId,confirmation,mode" &&
    body.accountId === authenticatedUserId &&
    body.mode === "permanent" &&
    body.confirmation === "DELETE"
  );
}

export function permanentRetryId(value: unknown): string | null {
  if (!value || typeof value !== "object" || Array.isArray(value)) return null;
  const body = value as Record<string, unknown>;
  return Object.keys(body).sort().join(",") === "mode,requestId" &&
    body.mode === "retry-permanent" &&
    typeof body.requestId === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      body.requestId,
    )
    ? body.requestId
    : null;
}

function userPrefix(userId: string) {
  if (
    !/^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
      userId,
    )
  ) {
    throw new Error("INVALID_PURGE_TARGET");
  }
  return `${userId}/`;
}

async function checked(
  request: AdminRequest,
  path: string,
  init?: RequestInit,
) {
  const response = await request(path, init);
  if (!response.ok) throw new Error("ACCOUNT_PURGE_UNAVAILABLE");
  return response;
}

export async function sweepAccountStorage(
  request: AdminRequest,
  userId: string,
) {
  const root = userPrefix(userId);
  let pages = 0;
  async function drain(
    bucket: string,
    prefix: string,
    depth = 0,
  ): Promise<void> {
    for (;;) {
      // Bound each attempt; a retry resumes after already deleted objects.
      if (++pages > 40 || depth > 16) throw new Error("ACCOUNT_PURGE_RETRY");
      const response = await checked(
        request,
        `/storage/v1/object/list/${bucket}`,
        {
          method: "POST",
          body: JSON.stringify({
            prefix,
            limit: 100,
            offset: 0,
            sortBy: { column: "name", order: "asc" },
          }),
        },
      );
      const entries = (await response.json()) as Array<{
        id: string | null;
        name: string;
      }>;
      if (!Array.isArray(entries)) throw new Error("INVALID_STORAGE_RESPONSE");
      if (!entries.length) return;
      const files: string[] = [];
      for (const entry of entries) {
        if (
          !entry.name ||
          /[/\\]/.test(entry.name) ||
          entry.name === "." ||
          entry.name === ".."
        ) {
          throw new Error("INVALID_STORAGE_PATH");
        }
        const path = `${prefix}${entry.name}`;
        if (entry.id === null) await drain(bucket, `${path}/`, depth + 1);
        else files.push(path);
      }
      if (files.length)
        await checked(request, `/storage/v1/object/${bucket}`, {
          method: "DELETE",
          body: JSON.stringify({ prefixes: files }),
        });
    }
  }
  for (const bucket of ["avatars", "profile-social-cards"])
    await drain(bucket, root);
}

export async function purgeAccount(request: AdminRequest, userId: string) {
  userPrefix(userId);
  // This durable cleanup record also protects legacy scheduled purges.
  await checked(request, "/rest/v1/account_storage_cleanup_jobs", {
    method: "POST",
    headers: { prefer: "resolution=ignore-duplicates,return=minimal" },
    body: JSON.stringify({ user_id: userId }),
  });
  await sweepAccountStorage(request, userId);
  const deleted = await request(`/auth/v1/admin/users/${userId}`, {
    method: "DELETE",
    body: JSON.stringify({ should_soft_delete: false }),
  });
  if (!deleted.ok) {
    const failure = (await deleted.json().catch(() => null)) as {
      code?: string;
    } | null;
    if (deleted.status !== 404 || failure?.code !== "user_not_found") {
      throw new Error("ACCOUNT_AUTH_DELETE_FAILED");
    }
  }
  // Auth deletion succeeded. A later storage sweep covers uploads that were
  // already in flight when the profile became private/deleting.
  await checked(
    request,
    `/rest/v1/account_storage_cleanup_jobs?user_id=eq.${userId}`,
    {
      method: "PATCH",
      body: JSON.stringify({
        auth_deleted_at: new Date().toISOString(),
        cleanup_after: new Date(Date.now() + 15 * 60_000).toISOString(),
      }),
    },
  ).catch(() => undefined); // The durable job still exists and can retry after Auth deletion.
}
