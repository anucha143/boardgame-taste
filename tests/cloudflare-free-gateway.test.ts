import { describe, expect, it, vi } from "vitest";

import {
  createFreeGateway,
  isDynamicGatewayPath,
  parseDynamicOrigin,
  type FreeGatewayEnv,
} from "../cloudflare-free-gateway";

function env(overrides: Partial<FreeGatewayEnv> = {}): FreeGatewayEnv {
  return {
    ASSETS: {
      fetch: vi.fn(async () => new Response("static", { status: 200 })),
    },
    ...overrides,
  };
}

describe("Cloudflare Free static/dynamic gateway", () => {
  it("keeps the dynamic allowlist explicit", () => {
    expect(isDynamicGatewayPath("/api/health")).toBe(true);
    expect(isDynamicGatewayPath("/en/home")).toBe(true);
    expect(isDynamicGatewayPath("/en/u/player")).toBe(true);
    expect(isDynamicGatewayPath("/en")).toBe(false);
    expect(isDynamicGatewayPath("/en/privacy")).toBe(false);
    expect(isDynamicGatewayPath("/not-an-api/path")).toBe(false);
  });

  it("serves a non-dynamic fallback through the asset binding", async () => {
    const bindings = env();
    const response = await createFreeGateway().fetch(
      new Request("https://static.example/en/privacy"),
      bindings,
    );
    expect(await response.text()).toBe("static");
    expect(bindings.ASSETS.fetch).toHaveBeenCalledOnce();
  });

  it("fails closed when a dynamic backend is missing or self-referential", async () => {
    const gateway = createFreeGateway();
    const missing = await gateway.fetch(
      new Request("https://static.example/api/health"),
      env(),
    );
    expect(missing.status).toBe(503);
    await expect(missing.json()).resolves.toEqual({
      error: "DYNAMIC_ORIGIN_UNAVAILABLE",
    });

    expect(
      parseDynamicOrigin(
        "https://static.example",
        new URL("https://static.example/api/health"),
      ),
    ).toBeNull();

    expect(
      parseDynamicOrigin(
        "http://backend.example",
        new URL("http://localhost:8787/api/health"),
      ),
    ).toBeNull();
    expect(
      parseDynamicOrigin(
        "http://localhost:3000",
        new URL("http://localhost:8787/api/health"),
      )?.origin,
    ).toBe("http://localhost:3000");
  });

  it("proxies cookies and rewrites same-backend redirects to the public origin", async () => {
    const backendFetch = vi.fn(async (request: Request) => {
      expect(request.url).toBe(
        "https://backend.example/en/auth/callback?code=1",
      );
      expect(request.headers.get("cookie")).toBe("session=abc");
      expect(request.headers.get("x-forwarded-host")).toBe("static.example");
      return new Response(null, {
        status: 302,
        headers: {
          location: "https://backend.example/en/home",
          "set-cookie":
            "session=next; Path=/; Domain=backend.example; HttpOnly; Secure; SameSite=Lax",
        },
      });
    });
    const response = await createFreeGateway(backendFetch).fetch(
      new Request("https://static.example/en/auth/callback?code=1", {
        headers: { cookie: "session=abc" },
      }),
      env({ DYNAMIC_ORIGIN: "https://backend.example" }),
    );

    expect(response.status).toBe(302);
    expect(response.headers.get("location")).toBe(
      "https://static.example/en/home",
    );
    expect(response.headers.get("set-cookie")).not.toContain("Domain=");
    expect(response.headers.get("x-boardgametaste-route")).toBe(
      "dynamic-gateway",
    );
  });

  it("preserves the backend CSRF guard without trusting a foreign origin", async () => {
    const backendFetch = vi.fn(async (request: Request) => {
      expect(request.headers.get("origin")).toBe("https://backend.example");
      return new Response(null, { status: 204 });
    });
    const gateway = createFreeGateway(backendFetch);
    const bindings = env({ DYNAMIC_ORIGIN: "https://backend.example" });

    const accepted = await gateway.fetch(
      new Request("https://static.example/api/events", {
        method: "POST",
        headers: { origin: "https://static.example" },
      }),
      bindings,
    );
    expect(accepted.status).toBe(204);
    expect(backendFetch).toHaveBeenCalledOnce();

    const rejected = await gateway.fetch(
      new Request("https://static.example/api/events", {
        method: "POST",
        headers: { origin: "https://attacker.example" },
      }),
      bindings,
    );
    expect(rejected.status).toBe(403);
    await expect(rejected.json()).resolves.toEqual({
      error: "CROSS_ORIGIN_MUTATION",
    });
    expect(backendFetch).toHaveBeenCalledOnce();
  });

  it("reports gateway health without revealing the backend origin", async () => {
    const response = await createFreeGateway().fetch(
      new Request("https://static.example/__edge/health"),
      env({ DYNAMIC_ORIGIN: "https://backend.example" }),
    );
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      service: "boardgametaste-free-gateway",
      dynamicOriginConfigured: true,
    });
  });
});
