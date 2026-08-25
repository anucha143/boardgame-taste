import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createFreeGateway,
  isDynamicGatewayPath,
  parseDynamicOrigin,
} from "../cloudflare-free-gateway";

function env(overrides: Partial<FreeGatewayEnv> = {}): FreeGatewayEnv {
  return {
    ASSETS: {
      fetch: vi.fn(async () => new Response("static", { status: 200 })),
    },
    ...overrides,
  } as FreeGatewayEnv;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("Cloudflare Free static/dynamic gateway", () => {
  it("keeps the dynamic allowlist explicit", () => {
    expect(isDynamicGatewayPath("/api/health")).toBe(true);
    expect(isDynamicGatewayPath("/_next/static/chunks/app.js")).toBe(true);
    expect(isDynamicGatewayPath("/_next/image")).toBe(true);
    expect(isDynamicGatewayPath("/en/home")).toBe(false);
    expect(isDynamicGatewayPath("/en/library")).toBe(false);
    expect(isDynamicGatewayPath("/en/plays")).toBe(false);
    expect(isDynamicGatewayPath("/en/plays/new")).toBe(false);
    expect(isDynamicGatewayPath("/en/plays/abc/edit")).toBe(true);
    expect(isDynamicGatewayPath("/en/settings")).toBe(false);
    expect(isDynamicGatewayPath("/en/u/player")).toBe(true);
    expect(isDynamicGatewayPath("/en/auth/callback")).toBe(true);
    expect(isDynamicGatewayPath("/en/auth/mfa")).toBe(true);
    expect(isDynamicGatewayPath("/en/auth/sign-in")).toBe(false);
    expect(isDynamicGatewayPath("/en/auth/sign-up")).toBe(false);
    expect(isDynamicGatewayPath("/en/discover")).toBe(false);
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
      new Request("https://static.example/api/health?deep=1"),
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
      expect(request.headers.get("x-forwarded-host")).toBe("static.example");
      expect(request.headers.get("sec-fetch-site")).toBeNull();
      return new Response(null, { status: 204 });
    });
    const gateway = createFreeGateway(backendFetch);
    const bindings = env({ DYNAMIC_ORIGIN: "https://backend.example" });

    const accepted = await gateway.fetch(
      new Request("https://static.example/api/events", {
        method: "POST",
        headers: {
          origin: "https://static.example",
          "sec-fetch-site": "same-origin",
        },
      }),
      bindings,
    );
    expect(accepted.status).toBe(204);
    expect(backendFetch).toHaveBeenCalledOnce();

    const acceptedWithoutOrigin = await gateway.fetch(
      new Request("https://static.example/api/events", { method: "POST" }),
      bindings,
    );
    expect(acceptedWithoutOrigin.status).toBe(204);
    expect(backendFetch).toHaveBeenCalledTimes(2);

    const rejectedByFetchMetadata = await gateway.fetch(
      new Request("https://static.example/api/events", {
        method: "POST",
        headers: { "sec-fetch-site": "cross-site" },
      }),
      bindings,
    );
    expect(rejectedByFetchMetadata.status).toBe(403);
    expect(backendFetch).toHaveBeenCalledTimes(2);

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
    expect(backendFetch).toHaveBeenCalledTimes(2);
  });

  it("injects the configured Vercel bypass and rejects a missing one", async () => {
    const backendFetch = vi.fn(async (request: Request) => {
      expect(request.headers.get("x-vercel-protection-bypass")).toBe(
        "edge-owned-bypass",
      );
      expect(request.headers.get("x-vercel-set-bypass-cookie")).toBeNull();
      return new Response("ok");
    });
    const gateway = createFreeGateway(backendFetch);
    const request = new Request("https://static.example/api/health?deep=1", {
      headers: {
        "x-vercel-protection-bypass": "attacker-value",
        "x-vercel-set-bypass-cookie": "true",
      },
    });

    const accepted = await gateway.fetch(
      request,
      env({
        DYNAMIC_ORIGIN: "https://backend.vercel.app",
        VERCEL_AUTOMATION_BYPASS_SECRET: "edge-owned-bypass",
      }),
    );
    expect(accepted.status).toBe(200);
    expect(backendFetch).toHaveBeenCalledOnce();

    const rejected = await gateway.fetch(
      request,
      env({ DYNAMIC_ORIGIN: "https://backend.vercel.app" }),
    );
    expect(rejected.status).toBe(503);
    await expect(rejected.json()).resolves.toEqual({
      error: "VERCEL_BYPASS_UNAVAILABLE",
    });
    expect(backendFetch).toHaveBeenCalledOnce();
  });

  it("never forwards Vercel bypass headers to a non-Vercel backend", async () => {
    const backendFetch = vi.fn(async (request: Request) => {
      expect(request.headers.get("x-vercel-protection-bypass")).toBeNull();
      expect(request.headers.get("x-vercel-set-bypass-cookie")).toBeNull();
      return new Response("ok");
    });
    const gateway = createFreeGateway(backendFetch);

    const response = await gateway.fetch(
      new Request("https://static.example/api/health?deep=1", {
        headers: {
          "x-vercel-protection-bypass": "attacker-value",
          "x-vercel-set-bypass-cookie": "true",
        },
      }),
      env({
        DYNAMIC_ORIGIN: "https://backend.example",
        VERCEL_AUTOMATION_BYPASS_SECRET: "edge-owned-bypass",
      }),
    );

    expect(response.status).toBe(200);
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
      vercelBypassConfigured: false,
    });
  });

  it("serves shallow application health inside the thin Worker", async () => {
    const backendFetch = vi.fn();
    const response = await createFreeGateway(backendFetch).fetch(
      new Request("https://static.example/api/health", {
        headers: { "x-request-id": "00000000-0000-4000-8000-000000000008" },
      }),
      env(),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("x-boardgametaste-route")).toBe("thin-worker");
    await expect(response.json()).resolves.toMatchObject({
      service: "boardgametaste-free-gateway",
      status: "ok",
      requestId: "00000000-0000-4000-8000-000000000008",
    });
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("keeps background refresh secret-protected and off the request CPU path", async () => {
    const backendFetch = vi.fn(async (request: Request) => {
      expect(request.url).toBe("https://backend.example/api/cron/bgg-refresh");
      expect(request.headers.get("authorization")).toBe("Bearer cron-secret");
      return Response.json({ ok: true });
    });
    const bindings = env({
      PUBLIC_SITE_URL: "https://static.example",
      DYNAMIC_ORIGIN: "https://backend.example",
      CRON_SECRET: "cron-secret",
      BACKGROUND_TRIGGER_SECRET: "background-secret",
    });
    const denied = await createFreeGateway(backendFetch).fetch(
      new Request("https://static.example/__edge/background", {
        method: "POST",
        headers: { authorization: "Bearer wrong" },
      }),
      bindings,
    );
    expect(denied.status).toBe(401);

    const accepted = await createFreeGateway(backendFetch).fetch(
      new Request("https://static.example/__edge/background", {
        method: "POST",
        headers: { authorization: "Bearer background-secret" },
      }),
      bindings,
    );
    expect(accepted.status).toBe(200);
    expect(accepted.headers.get("x-boardgametaste-route")).toBe(
      "background-orchestrator",
    );
    expect(backendFetch).toHaveBeenCalledOnce();
  });

  it("runs the same protected refresh from the scheduled handler", async () => {
    const backendFetch = vi.fn(async (request: Request) => {
      expect(request.url).toBe("https://backend.example/api/cron/bgg-refresh");
      expect(request.headers.get("authorization")).toBe("Bearer cron-secret");
      return Response.json({ ok: true });
    });
    let scheduledWork: Promise<unknown> | undefined;
    const gateway = createFreeGateway(backendFetch);

    await gateway.scheduled(
      {} as ScheduledController,
      env({
        PUBLIC_SITE_URL: "https://static.example",
        DYNAMIC_ORIGIN: "https://backend.example",
        VERCEL_AUTOMATION_BYPASS_SECRET: "bypass-secret",
        CRON_SECRET: "cron-secret",
      }),
      {
        waitUntil(value) {
          scheduledWork = value;
        },
      } as ExecutionContext,
    );
    await scheduledWork;

    expect(backendFetch).toHaveBeenCalledOnce();
  });

  it("serves bounded catalog discovery through Supabase RPC without the compatibility backend", async () => {
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/rpc/consume_api_rate_limit")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/bgg_catalog_snapshots")) {
        return Response.json([
          {
            id: "00000000-0000-4000-8000-000000000001",
            status: "active",
            activated_at: "2026-08-25T00:00:00.000Z",
            source_fetched_at: "2026-08-24T00:00:00.000Z",
          },
        ]);
      }
      if (url.pathname.endsWith("/rpc/discover_bgg_catalog")) {
        return Response.json([
          discoveryRow(230802, "Azul", 1),
          discoveryRow(224517, "Brass: Birmingham", 2),
        ]);
      }
      if (url.pathname.endsWith("/rpc/enqueue_bgg_detail_hydration")) {
        return Response.json(1);
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", supabaseFetch);
    const backendFetch = vi.fn();
    const response = await createFreeGateway(backendFetch).fetch(
      new Request(
        "https://static.example/api/catalog/discover?q=Azul&limit=1",
        { headers: { "cf-connecting-ip": "203.0.113.10" } },
      ),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
        RATE_LIMIT_SECRET: "rate-limit-secret",
        CATALOG_DISCOVERY_CURSOR_SECRET: "cursor-secret",
      }),
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("x-boardgametaste-route")).toBe("thin-worker");
    const body = (await response.json()) as {
      pageInfo: { nextCursor: string };
    };
    expect(body).toMatchObject({
      items: [{ bggId: 230802, primaryName: "Azul" }],
      pageInfo: { hasNextPage: true },
      detailHydration: { status: "scheduled", candidateIds: [230802] },
    });
    const cursor = String(body.pageInfo.nextCursor);
    const tamperAt = Math.floor(cursor.length / 2);
    const tamperedCursor = `${cursor.slice(0, tamperAt)}${cursor[tamperAt] === "a" ? "b" : "a"}${cursor.slice(tamperAt + 1)}`;
    const tampered = await createFreeGateway(backendFetch).fetch(
      new Request(
        `https://static.example/api/catalog/discover?q=Azul&limit=1&cursor=${tamperedCursor}`,
        { headers: { "cf-connecting-ip": "203.0.113.10" } },
      ),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
        RATE_LIMIT_SECRET: "rate-limit-secret",
        CATALOG_DISCOVERY_CURSOR_SECRET: "cursor-secret",
      }),
    );
    expect(tampered.status).toBe(400);
    await expect(tampered.json()).resolves.toMatchObject({
      error: { code: "CATALOG_INPUT_INVALID" },
    });
    expect(supabaseFetch).toHaveBeenCalledTimes(5);
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("projects cached browse and search contracts from the thin discovery RPC", async () => {
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/rpc/consume_api_rate_limit")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/bgg_catalog_snapshots")) {
        return Response.json([
          {
            id: "00000000-0000-4000-8000-000000000001",
            status: "active",
            activated_at: "2026-08-25T00:00:00.000Z",
            source_fetched_at: "2026-08-24T00:00:00.000Z",
          },
        ]);
      }
      if (url.pathname.endsWith("/rpc/discover_bgg_catalog")) {
        return Response.json([discoveryRow(230802, "Azul", 1)]);
      }
      if (url.pathname.endsWith("/rpc/enqueue_bgg_detail_hydration")) {
        return Response.json(1);
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", supabaseFetch);
    const backendFetch = vi.fn();
    const bindings = env({
      SUPABASE_URL: "https://preview.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
      RATE_LIMIT_SECRET: "rate-limit-secret",
      CATALOG_DISCOVERY_CURSOR_SECRET: "cursor-secret",
    });

    const browse = await createFreeGateway(backendFetch).fetch(
      new Request("https://static.example/api/catalog/browse"),
      bindings,
    );
    expect(browse.status).toBe(200);
    await expect(browse.json()).resolves.toMatchObject({
      data: {
        games: [{ bggId: 230802, primaryName: "Azul" }],
        expanding: true,
      },
      cache: "indexed",
      fetchedAt: "2026-08-25T00:00:00.000Z",
    });

    const search = await createFreeGateway(backendFetch).fetch(
      new Request("https://static.example/api/catalog/search?q=Azul"),
      bindings,
    );
    expect(search.status).toBe(200);
    await expect(search.json()).resolves.toMatchObject({
      data: { games: [{ bggId: 230802, primaryName: "Azul" }] },
      cache: "indexed",
    });
    expect(backendFetch).not.toHaveBeenCalled();
  });
});

function discoveryRow(bggId: number, name: string, rank: number) {
  return {
    bgg_id: bggId,
    primary_name: name,
    year_published: 2017,
    game_rank: rank,
    average_rating: 7.8,
    game_type: "boardgame",
    thumbnail_url: null,
    image_url: null,
    min_players: 2,
    max_players: 4,
    min_playtime_minutes: 30,
    max_playtime_minutes: 60,
    bgg_rating: 7.8,
    complexity_weight: 2.1,
    categories: [],
    mechanics: [],
    detail_available: false,
    detail_source_fetched_at: null,
    result_count: 2,
    detail_count: 0,
    detail_newest_at: null,
    sort_score: 1,
    rank_key: rank,
    rating_key: 7.8,
    name_key: name.toLowerCase(),
    year_key: 2017,
    complexity_key: 2.1,
  };
}
