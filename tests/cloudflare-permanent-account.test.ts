// @vitest-environment node
import { afterEach, describe, expect, it, vi } from "vitest";
import { createFreeGateway } from "../cloudflare-free-gateway";

const userId = "91111111-1111-4111-8111-111111111111";
const bindings = {
  SUPABASE_URL: "https://local-test.supabase.co",
  SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
  SUPABASE_SERVICE_ROLE_KEY: "sb_secret_test",
} as FreeGatewayEnv;
const consent = {
  accountId: userId,
  mode: "permanent",
  confirmation: "DELETE",
};
afterEach(() => vi.unstubAllGlobals());

describe("Worker permanent account deletion", () => {
  it.each([
    { body: undefined, storageStatus: 200, expected: 400 },
    {
      body: { ...consent, confirmation: "delete" },
      storageStatus: 200,
      expected: 400,
    },
    {
      body: { ...consent, userId: "someone-else" },
      storageStatus: 200,
      expected: 400,
    },
    {
      body: { ...consent, accountId: "another-account" },
      storageStatus: 200,
      expected: 400,
    },
    { body: consent, storageStatus: 503, expected: 202 },
    { body: consent, storageStatus: 200, expected: 200 },
  ])(
    "confirms before purging and returns $expected for storage $storageStatus",
    async ({ body, storageStatus, expected }) => {
      const calls: string[] = [];
      vi.stubGlobal(
        "fetch",
        vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
          const url = new URL(String(input));
          calls.push(url.pathname);
          if (url.pathname === "/auth/v1/user")
            return Response.json({ id: userId });
          if (url.pathname.endsWith("/has_sufficient_aal"))
            return Response.json(true);
          if (url.pathname.endsWith("/request_permanent_account_deletion")) {
            expect(JSON.parse(String(init?.body))).toEqual({
              p_confirmation: "DELETE",
            });
            expect(new Headers(init?.headers).get("authorization")).toBe(
              "Bearer owner-token",
            );
            return Response.json({ mode: "permanent" });
          }
          if (url.pathname.includes("/storage/"))
            return Response.json([], { status: storageStatus });
          if (url.pathname.startsWith("/auth/v1/admin/"))
            expect(url.pathname).toBe(`/auth/v1/admin/users/${userId}`);
          return Response.json({});
        }),
      );
      const response = await createFreeGateway().fetch(
        new Request("https://app.example/api/me/account", {
          method: "DELETE",
          headers: {
            origin: "https://app.example",
            authorization: "Bearer owner-token",
            "content-type": "application/json",
          },
          ...(body ? { body: JSON.stringify(body) } : {}),
        }),
        bindings,
      );
      expect(response.status).toBe(expected);
      expect(calls.includes("/rest/v1/rpc/request_account_deletion")).toBe(
        false,
      );
      if (expected === 400) expect(calls).toHaveLength(2);
      if (expected === 202) {
        expect(calls.some((path) => path.startsWith("/auth/v1/admin"))).toBe(
          false,
        );
        await expect(response.json()).resolves.toMatchObject({
          ok: false,
          status: "pending",
        });
      }
      if (expected === 200)
        await expect(response.json()).resolves.toMatchObject({
          ok: true,
          status: "deleted",
        });
    },
  );

  it("binds retry to existing intent and never purges when that request belongs to another account", async () => {
    const calls: string[] = [];
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const path = new URL(String(input)).pathname;
        calls.push(path);
        if (path === "/auth/v1/user") return Response.json({ id: userId });
        if (path.endsWith("/has_sufficient_aal")) return Response.json(true);
        if (path.endsWith("/retry_permanent_account_deletion"))
          return Response.json({ code: "42501" }, { status: 403 });
        throw new Error(
          "Must not create new intent or purge on rejected retry",
        );
      }),
    );
    const response = await createFreeGateway().fetch(
      new Request("https://app.example/api/me/account", {
        method: "DELETE",
        headers: {
          origin: "https://app.example",
          authorization: "Bearer owner-token",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          mode: "retry-permanent",
          requestId: "22222222-2222-4222-8222-222222222222",
        }),
      }),
      bindings,
    );
    expect(response.status).toBe(503);
    expect(calls).toHaveLength(3);
  });
});
