import { describe, expect, it, vi } from "vitest";

import { purgeAccountIdentity } from "./deletion.server";

function adminClient({
  avatarPath = null,
  avatarError = null,
  deleteError = null,
}: {
  avatarPath?: string | null;
  avatarError?: { statusCode?: string } | null;
  deleteError?: { code?: string } | null;
} = {}) {
  const maybeSingle = vi.fn().mockResolvedValue({
    data: { avatar_path: avatarPath },
    error: null,
  });
  const remove = vi.fn().mockResolvedValue({ error: avatarError });
  const deleteUser = vi.fn().mockResolvedValue({ error: deleteError });
  const client = {
    from: vi.fn(() => ({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({ maybeSingle })),
      })),
    })),
    storage: { from: vi.fn(() => ({ remove })) },
    auth: { admin: { deleteUser } },
  };
  return { client, deleteUser, remove };
}

describe("purgeAccountIdentity", () => {
  it("removes the avatar before deleting the auth identity", async () => {
    const { client, deleteUser, remove } = adminClient({
      avatarPath: "user-1/avatar.webp",
    });

    await expect(
      purgeAccountIdentity(client as never, "user-1"),
    ).resolves.toEqual({ ok: true });
    expect(remove).toHaveBeenCalledWith(["user-1/avatar.webp"]);
    expect(deleteUser).toHaveBeenCalledWith("user-1");
    expect(remove.mock.invocationCallOrder[0]).toBeLessThan(
      deleteUser.mock.invocationCallOrder[0]!,
    );
  });

  it("leaves the identity queued when avatar cleanup fails", async () => {
    const { client, deleteUser } = adminClient({
      avatarPath: "user-1/avatar.webp",
      avatarError: { statusCode: "503" },
    });

    await expect(
      purgeAccountIdentity(client as never, "user-1"),
    ).resolves.toEqual({ ok: false, code: "503" });
    expect(deleteUser).not.toHaveBeenCalled();
  });
});
