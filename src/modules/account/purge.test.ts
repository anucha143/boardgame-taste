// @vitest-environment node
import { describe, expect, it, vi } from "vitest";
import { isPermanentConfirmation, purgeAccount } from "./purge";

const userId = "11111111-1111-4111-8111-111111111111";

describe("permanent account purge", () => {
  it("requires explicit new consent, rejecting old clients and arbitrary targets", () => {
    expect(
      isPermanentConfirmation(
        { accountId: userId, mode: "permanent", confirmation: "DELETE" },
        userId,
      ),
    ).toBe(true);
    for (const body of [
      null,
      {},
      { confirmation: "DELETE" },
      { mode: "permanent", confirmation: "delete" },
      { mode: "permanent", confirmation: "DELETE", userId },
    ])
      expect(isPermanentConfirmation(body, userId)).toBe(false);
  });

  it("drains multiple pages, old versions and nested files before hard-deleting Auth", async () => {
    const objects = new Map([
      [
        "avatars",
        new Set([
          ...Array.from({ length: 105 }, (_, i) => `${userId}/${i}.webp`),
          `${userId}/old/nested.webp`,
          "other-user/keep.webp",
        ]),
      ],
      [
        "profile-social-cards",
        new Set([`${userId}/old.png`, `${userId}/new.png`]),
      ],
    ]);
    const calls: string[] = [];
    const request = vi.fn(async (path: string, init?: RequestInit) => {
      calls.push(path);
      const body = init?.body ? JSON.parse(String(init.body)) : {};
      if (path.includes("/object/list/")) {
        const bucket = path.split("/").at(-1)!;
        expect(body.offset).toBe(0);
        const names = [...objects.get(bucket)!]
          .filter((key) => key.startsWith(body.prefix))
          .map((key) => key.slice(body.prefix.length));
        const entries = [...new Set(names.map((name) => name.split("/")[0]!))]
          .sort()
          .slice(0, 100)
          .map((name) => ({ name, id: names.includes(name) ? name : null }));
        return Response.json(entries);
      }
      if (path.includes("/storage/v1/object/")) {
        const bucket = path.split("/").at(-1)!;
        for (const key of body.prefixes) {
          expect(key.startsWith(`${userId}/`)).toBe(true);
          objects.get(bucket)!.delete(key);
        }
      }
      if (path.includes("/auth/v1/admin/users/")) {
        expect(body.should_soft_delete).toBe(false);
        expect([...objects.get("avatars")!]).toEqual(["other-user/keep.webp"]);
        expect(objects.get("profile-social-cards")!.size).toBe(0);
      }
      return Response.json({});
    });
    await purgeAccount(request, userId);
    expect(calls[0]).toBe("/rest/v1/account_storage_cleanup_jobs");
    expect(calls).toContain(`/auth/v1/admin/users/${userId}`);
    expect(calls.at(-1)).toContain("account_storage_cleanup_jobs?user_id=eq.");
  });

  it("retains the Auth account when storage cleanup fails", async () => {
    const request = vi.fn(async (path: string) =>
      path.includes("storage")
        ? new Response(null, { status: 503 })
        : Response.json({}),
    );
    await expect(purgeAccount(request, userId)).rejects.toThrow();
    expect(request.mock.calls.some(([path]) => path.includes("/auth/"))).toBe(
      false,
    );
  });

  it("does not report completion on Auth failure and tolerates a confirmed missing Auth user on retry", async () => {
    for (const status of [500, 404]) {
      const request = vi.fn(async (path: string) => {
        if (path.includes("/auth/"))
          return Response.json({ code: "user_not_found" }, { status });
        return Response.json(path.includes("/object/list/") ? [] : {});
      });
      if (status === 500)
        await expect(purgeAccount(request, userId)).rejects.toThrow(
          "ACCOUNT_AUTH_DELETE_FAILED",
        );
      else await expect(purgeAccount(request, userId)).resolves.toBeUndefined();
    }
  });
});
