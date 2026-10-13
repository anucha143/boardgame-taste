import { afterEach, describe, expect, it, vi } from "vitest";

import {
  createFreeGateway,
  isDynamicGatewayPath,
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
  it("permanently redirects the homepage to the landing page, preserving query parameters", async () => {
    const bindings = env();
    const response = await createFreeGateway().fetch(
      new Request("https://example.com/?utm_source=search"),
      bindings,
    );
    expect(response.status).toBe(308);
    expect(response.headers.get("location")).toBe(
      "https://example.com/en?utm_source=search",
    );
    expect(bindings.ASSETS.fetch).not.toHaveBeenCalled();
  });

  it("keeps the dynamic allowlist explicit", () => {
    expect(isDynamicGatewayPath("/api/health")).toBe(true);
    expect(isDynamicGatewayPath("/_next/static/chunks/app.js")).toBe(true);
    expect(isDynamicGatewayPath("/_next/image")).toBe(true);
    expect(isDynamicGatewayPath("/en/home")).toBe(false);
    expect(isDynamicGatewayPath("/en/library")).toBe(false);
    expect(isDynamicGatewayPath("/en/plays")).toBe(false);
    expect(isDynamicGatewayPath("/en/plays/new")).toBe(false);
    expect(isDynamicGatewayPath("/en/plays/abc/edit")).toBe(false);
    expect(isDynamicGatewayPath("/en/settings")).toBe(false);
    expect(isDynamicGatewayPath("/en/u/player")).toBe(false);
    expect(isDynamicGatewayPath("/en/auth/callback")).toBe(false);
    expect(isDynamicGatewayPath("/en/auth/mfa")).toBe(false);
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

  it("fails closed for routes that were not migrated to the thin Worker", async () => {
    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/me/export"),
      env(),
    );
    expect(response.status).toBe(404);
    await expect(response.json()).resolves.toEqual({
      error: "ROUTE_NOT_FOUND",
    });
  });

  it("reports gateway health without revealing the backend origin", async () => {
    const response = await createFreeGateway().fetch(
      new Request("https://static.example/__edge/health"),
      env(),
    );
    await expect(response.json()).resolves.toEqual({
      status: "ok",
      service: "boardgametaste-free-gateway",
      architecture: "cloudflare-static-supabase",
      compatibilityBackend: false,
    });
  });

  it.each([
    ["/api/auth/oauth-consent", "POST"],
    ["/api/auth/oauth-activate", "POST"],
    ["/api/catalog/hydration", "POST"],
    ["/api/catalog/preferences", "POST"],
    ["/api/recommendations/snapshot", "POST"],
    ["/api/recommendations/feedback", "POST"],
    ["/api/me/account", "POST"],
    ["/api/me/account", "DELETE"],
    ["/api/events", "POST"],
    ["/api/profiles/player/block", "POST"],
    ["/api/profiles/player/block", "DELETE"],
    ["/api/reports", "POST"],
    ["/api/moderation/reports", "PATCH"],
    ["/api/profiles/player/share-card", "POST"],
    ["/api/me/avatar", "POST"],
    ["/api/me/avatar", "DELETE"],
  ])("rejects an originless mutation for %s", async (path, method) => {
    const supabaseFetch = vi.fn();
    vi.stubGlobal("fetch", supabaseFetch);

    const response = await createFreeGateway().fetch(
      new Request(`https://static.example${path}`, { method }),
      env(),
    );

    expect(response.status).toBe(403);
    expect(supabaseFetch).not.toHaveBeenCalled();
  });

  it("rejects cross-site mutation metadata even with a matching Origin", async () => {
    const supabaseFetch = vi.fn();
    vi.stubGlobal("fetch", supabaseFetch);

    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/events", {
        method: "POST",
        headers: {
          origin: "https://static.example",
          "sec-fetch-site": "cross-site",
        },
      }),
      env(),
    );

    expect(response.status).toBe(403);
    expect(supabaseFetch).not.toHaveBeenCalled();
  });

  it("denies a privileged mutation when Supabase reports stale AAL", async () => {
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) {
        return Response.json({
          id: "00000000-0000-4000-8000-000000000099",
        });
      }
      if (url.pathname.endsWith("/rpc/has_sufficient_aal")) {
        return Response.json(false);
      }
      return new Response(null, { status: 500 });
    });
    vi.stubGlobal("fetch", supabaseFetch);

    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/me/account", {
        method: "DELETE",
        headers: {
          authorization: "Bearer stale-aal-token",
          origin: "https://static.example",
        },
      }),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
      }),
    );

    expect(response.status).toBe(401);
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "AUTH_MFA_REQUIRED" },
    });
    expect(supabaseFetch).toHaveBeenCalledTimes(2);
  });

  it("loads deletion status and restores an account without the compatibility backend", async () => {
    const userId = "00000000-0000-4000-8000-000000000099";
    const purgeAfter = "2026-10-01T00:00:00Z";
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) {
        return Response.json({ id: userId });
      }
      if (url.pathname.endsWith("/rpc/has_sufficient_aal")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/rpc/get_own_account_status")) {
        return Response.json({
          accountStatus: "deleting",
          onboardingCompletedAt: "2026-08-01T00:00:00Z",
          deletion: {
            requestId: "11111111-1111-4111-8111-111111111111",
            status: "requested",
            purgeAfter,
          },
        });
      }
      if (url.pathname.endsWith("/rpc/cancel_account_deletion")) {
        return Response.json({
          restored: true,
          accountStatus: "active",
          onboardingCompletedAt: "2026-08-01T00:00:00Z",
        });
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", supabaseFetch);
    const bindings = env({
      SUPABASE_URL: "https://preview.supabase.co",
      SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
    });

    const statusResponse = await createFreeGateway().fetch(
      new Request("https://static.example/api/me/account", {
        headers: { authorization: "Bearer recovery-token" },
      }),
      bindings,
    );
    expect(statusResponse.status).toBe(200);
    await expect(statusResponse.json()).resolves.toMatchObject({
      accountStatus: "deleting",
      deletion: { purgeAfter },
    });

    const restoreResponse = await createFreeGateway().fetch(
      new Request("https://static.example/api/me/account", {
        method: "POST",
        headers: {
          authorization: "Bearer recovery-token",
          origin: "https://static.example",
        },
      }),
      bindings,
    );
    expect(restoreResponse.status).toBe(200);
    await expect(restoreResponse.json()).resolves.toMatchObject({
      ok: true,
      recovery: { restored: true, accountStatus: "active" },
    });
  });

  it.each([
    {
      name: "maps the explicit closed-window SQL state to conflict",
      upstreamBody: { code: "55000", message: "cancellation closed" },
      upstreamStatus: 500,
      expectedStatus: 409,
      expectedCode: "DELETE_CANCELLATION_CLOSED",
    },
    {
      name: "keeps unrelated PostgREST failures fail-closed",
      upstreamBody: { code: "PGRST202", message: "function unavailable" },
      upstreamStatus: 400,
      expectedStatus: 503,
      expectedCode: "DELETE_CANCELLATION_FAILED",
    },
  ])(
    "$name",
    async ({ upstreamBody, upstreamStatus, expectedStatus, expectedCode }) => {
      const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
        const url = new URL(String(input));
        if (url.pathname.endsWith("/auth/v1/user")) {
          return Response.json({
            id: "00000000-0000-4000-8000-000000000099",
          });
        }
        if (url.pathname.endsWith("/rpc/has_sufficient_aal")) {
          return Response.json(true);
        }
        if (url.pathname.endsWith("/rpc/cancel_account_deletion")) {
          return Response.json(upstreamBody, { status: upstreamStatus });
        }
        return new Response(null, { status: 404 });
      });
      vi.stubGlobal("fetch", supabaseFetch);

      const response = await createFreeGateway().fetch(
        new Request("https://static.example/api/me/account", {
          method: "POST",
          headers: {
            authorization: "Bearer recovery-token",
            origin: "https://static.example",
          },
        }),
        env({
          SUPABASE_URL: "https://preview.supabase.co",
          SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
        }),
      );

      expect(response.status).toBe(expectedStatus);
      await expect(response.json()).resolves.toMatchObject({
        error: { code: expectedCode },
      });
    },
  );

  it("serves shallow application health inside the thin Worker", async () => {
    const backendFetch = vi.fn();
    const response = await createFreeGateway().fetch(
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

  it("issues and activates OAuth consent without a compatibility backend", async () => {
    const userId = "00000000-0000-4000-8000-000000000099";
    const supabaseFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        if (url.pathname.endsWith("/rpc/consume_api_rate_limit")) {
          return Response.json(true);
        }
        if (url.pathname.endsWith("/auth/v1/user")) {
          expect(new Headers(init?.headers).get("authorization")).toBe(
            "Bearer user-access-token",
          );
          return Response.json({ id: userId });
        }
        if (url.pathname.endsWith("/rpc/has_sufficient_aal")) {
          return Response.json(true);
        }
        if (url.pathname.endsWith("/rest/v1/profiles")) {
          return Response.json([
            {
              account_status: "pending_consent",
              onboarding_completed_at: null,
            },
          ]);
        }
        if (url.pathname.endsWith("/rpc/activate_oauth_signup")) {
          return Response.json(true);
        }
        return new Response(null, { status: 404 });
      },
    );
    vi.stubGlobal("fetch", supabaseFetch);
    const backendFetch = vi.fn();
    const bindings = env({
      SUPABASE_URL: "https://preview.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
      RATE_LIMIT_SECRET: "rate-limit-secret",
    });
    const consentResponse = await createFreeGateway().fetch(
      new Request("https://static.example/api/auth/oauth-consent", {
        method: "POST",
        headers: {
          origin: "https://static.example",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          provider: "google",
          agreementsAccepted: true,
        }),
      }),
      bindings,
    );
    expect(consentResponse.status).toBe(200);
    const consent = (await consentResponse.json()) as { ticket: string };
    expect(consent.ticket).toMatch(/^[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+$/);

    const activationResponse = await createFreeGateway().fetch(
      new Request("https://static.example/api/auth/oauth-activate", {
        method: "POST",
        headers: {
          authorization: "Bearer user-access-token",
          origin: "https://static.example",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          provider: "google",
          intent: "sign-up",
          consent: consent.ticket,
        }),
      }),
      bindings,
    );
    expect(activationResponse.status).toBe(200);
    await expect(activationResponse.json()).resolves.toMatchObject({
      profile: {
        accountStatus: "active",
        onboardingCompletedAt: null,
      },
    });
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("persists recommendation snapshots without a compatibility backend", async () => {
    const userId = "00000000-0000-4000-8000-000000000099";
    const runId = "00000000-0000-4000-8000-000000000077";
    const supabaseFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        if (url.pathname.endsWith("/auth/v1/user")) {
          return Response.json({ id: userId });
        }
        if (url.pathname.endsWith("/rpc/has_sufficient_aal")) {
          return Response.json(true);
        }
        if (url.pathname.endsWith("/rpc/consume_api_rate_limit")) {
          return Response.json(true);
        }
        if (url.pathname.endsWith("/rest/v1/games")) {
          return Response.json([
            {
              id: "00000000-0000-4000-8000-000000000010",
              bgg_id: 230802,
            },
          ]);
        }
        if (url.pathname.endsWith("/rest/v1/recommendation_runs")) {
          return init?.method === "POST"
            ? Response.json([{ id: runId }], { status: 201 })
            : Response.json([]);
        }
        if (
          url.pathname.endsWith("/rest/v1/recommendation_items") ||
          url.pathname.endsWith("/rest/v1/product_events")
        ) {
          return new Response(null, { status: 201 });
        }
        return new Response(null, { status: 404 });
      },
    );
    vi.stubGlobal("fetch", supabaseFetch);
    const backendFetch = vi.fn();
    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/recommendations/snapshot", {
        method: "POST",
        headers: {
          authorization: "Bearer user-access-token",
          origin: "https://static.example",
          "content-type": "application/json",
        },
        body: JSON.stringify({
          items: [
            {
              gameId: 230802,
              score: 91,
              scoreComponents: { players: 20, complexity: 15 },
              reasonCodes: ["players", "complexity"],
            },
          ],
        }),
      }),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
        RATE_LIMIT_SECRET: "rate-limit-secret",
      }),
    );

    expect(response.status).toBe(201);
    await expect(response.json()).resolves.toMatchObject({
      data: { runId },
    });
    expect(backendFetch).not.toHaveBeenCalled();
  });

  it("loads the moderator queue with the user JWT and no compatibility backend", async () => {
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/auth/v1/user")) {
        return Response.json({
          id: "00000000-0000-4000-8000-000000000099",
        });
      }
      if (url.pathname.endsWith("/rpc/has_sufficient_aal")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/rpc/is_moderator")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/rest/v1/profile_reports")) {
        return Response.json([
          {
            id: "00000000-0000-4000-8000-000000000088",
            public_reference: "MM-20260826-TEST1",
            reason: "spam",
            details: null,
            content_snapshot: { username: "reported-user" },
            status: "open",
            created_at: "2026-08-26T00:00:00.000Z",
          },
        ]);
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", supabaseFetch);
    const backendFetch = vi.fn();
    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/moderation/reports", {
        headers: { authorization: "Bearer moderator-token" },
      }),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
      }),
    );

    expect(response.status).toBe(200);
    await expect(response.json()).resolves.toMatchObject({
      data: [
        {
          reference: "MM-20260826-TEST1",
          snapshot: { username: "reported-user" },
        },
      ],
    });
    expect(backendFetch).not.toHaveBeenCalled();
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
    const response = await createFreeGateway().fetch(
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
    const tampered = await createFreeGateway().fetch(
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

  it("reuses public results while retaining rate limits and fresh request IDs", async () => {
    const entries = new Map<string, Response>();
    vi.stubGlobal("caches", {
      open: async () => ({
        match: async (key: Request) => entries.get(key.url)?.clone(),
        put: async (key: Request, value: Response) => {
          entries.set(key.url, value.clone());
        },
      }),
    });
    let allow = true;
    let searches = 0;
    let limits = 0;
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL) => {
        const path = new URL(String(input)).pathname;
        if (path.endsWith("/consume_api_rate_limit")) {
          limits++;
          return Response.json(allow);
        }
        if (path.endsWith("/bgg_catalog_snapshots"))
          return Response.json([
            {
              id: "00000000-0000-4000-8000-000000000001",
              status: "active",
              activated_at: "2026-08-25T00:00:00.000Z",
              source_fetched_at: "2026-08-24T00:00:00.000Z",
            },
          ]);
        if (path.endsWith("/discover_bgg_catalog")) {
          searches++;
          return Response.json([
            { ...discoveryRow(230802, "Azul", 1), detail_available: true },
          ]);
        }
        return new Response(null, { status: 404 });
      }),
    );
    const bindings = env({
      SUPABASE_URL: "https://preview.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service",
      RATE_LIMIT_SECRET: "limit",
      CATALOG_DISCOVERY_CURSOR_SECRET: "cursor",
    });
    const fetchPage = (id: string, extra = {}) =>
      createFreeGateway().fetch(
        new Request(
          "https://static.example/api/catalog/discover?q=Azul&limit=1",
          {
            headers: { "x-request-id": id, ...extra },
          },
        ),
        bindings,
      );
    expect((await fetchPage("first")).headers.get("x-catalog-cache")).toBe(
      "MISS",
    );
    const hit = await fetchPage("second");
    expect(hit.headers.get("x-catalog-cache")).toBe("HIT");
    expect(await hit.json()).toMatchObject({
      requestId: "second",
      items: [{ primaryName: "Azul" }],
    });
    expect(searches).toBe(1);
    expect(limits).toBe(2);
    expect(
      (await fetchPage("member", { cookie: "session=private" })).headers.get(
        "x-catalog-cache",
      ),
    ).toBe("BYPASS");
    expect(searches).toBe(2);
    allow = false;
    expect((await fetchPage("blocked")).status).toBe(429);
    expect(searches).toBe(2);
  });

  it("loads missing search covers from BGG immediately and stores trusted image URLs", async () => {
    const background: Promise<unknown>[] = [];
    const inserts: unknown[] = [];
    const updates: Array<Record<string, unknown>> = [];
    const networkFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        if (url.origin === "https://boardgamegeek.com") {
          expect(url.pathname).toBe("/xmlapi2/thing");
          expect(url.searchParams.get("id")).toBe("230802,999999");
          expect(init?.redirect).toBe("manual");
          expect(new Headers(init?.headers).get("authorization")).toBe(
            "Bearer bgg-test-token",
          );
          return new Response(
            `<items>
              <item type="boardgame" id="230802">
                <thumbnail>https://cf.geekdo-images.com/azul-thumb.jpg</thumbnail>
                <image>https://cf.geekdo-images.com/azul.jpg</image>
              </item>
              <item type="boardgame" id="999999">
                <thumbnail>https://images.example/unsafe.jpg</thumbnail>
                <image>https://cf.geekdo-images.com.evil.example/unsafe.jpg</image>
              </item>
            </items>`,
            { headers: { "content-type": "text/xml" } },
          );
        }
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
            discoveryRow(999999, "Unsafe image", 2),
          ]);
        }
        if (url.pathname.endsWith("/rpc/enqueue_bgg_detail_hydration")) {
          return Response.json(2);
        }
        if (url.pathname.endsWith("/games") && init?.method === "POST") {
          expect(url.searchParams.get("on_conflict")).toBe("bgg_id");
          expect(new Headers(init.headers).get("prefer")).toBe(
            "resolution=ignore-duplicates,return=minimal",
          );
          inserts.push(JSON.parse(String(init.body)));
          return new Response(null, { status: 201 });
        }
        if (url.pathname.endsWith("/games") && init?.method === "PATCH") {
          updates.push(
            JSON.parse(String(init.body)) as Record<string, unknown>,
          );
          return new Response(null, { status: 204 });
        }
        return new Response(null, { status: 404 });
      },
    );
    vi.stubGlobal("fetch", networkFetch);

    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/catalog/search?q=az", {
        headers: { "cf-connecting-ip": "203.0.113.10" },
      }),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
        RATE_LIMIT_SECRET: "rate-limit-secret",
        CATALOG_DISCOVERY_CURSOR_SECRET: "cursor-secret",
        BGG_APPLICATION_TOKEN: "bgg-test-token",
      }),
      {
        waitUntil(promise) {
          background.push(promise);
        },
      } as ExecutionContext,
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("cache-control")).toBe("private, no-store");
    await expect(response.json()).resolves.toMatchObject({
      data: {
        games: [
          {
            bggId: 230802,
            thumbnailUrl: "https://cf.geekdo-images.com/azul-thumb.jpg",
            imageUrl: "https://cf.geekdo-images.com/azul.jpg",
          },
          { bggId: 999999, thumbnailUrl: null, imageUrl: null },
        ],
      },
    });
    await Promise.all(background);
    expect(inserts).toEqual([
      [
        {
          bgg_id: 230802,
          game_type: "boardgame",
          primary_name: "Azul",
          thumbnail_url: "https://cf.geekdo-images.com/azul-thumb.jpg",
          image_url: "https://cf.geekdo-images.com/azul.jpg",
          source_fetched_at: "1970-01-01T00:00:00.000Z",
          fresh_until: "1970-01-01T00:00:00.000Z",
          stale_until: "1970-01-01T00:00:00.000Z",
        },
      ],
    ]);
    expect(updates).toEqual([
      {
        thumbnail_url: "https://cf.geekdo-images.com/azul-thumb.jpg",
        image_url: "https://cf.geekdo-images.com/azul.jpg",
      },
    ]);
  });

  it("hydrates catalog rows that only contain an epoch placeholder", async () => {
    const paths: string[] = [];
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      paths.push(url.pathname);
      if (url.pathname.endsWith("/rpc/consume_api_rate_limit")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/rest/v1/games")) {
        return Response.json([
          { source_fetched_at: "1970-01-01T00:00:00.000Z" },
        ]);
      }
      if (url.pathname.endsWith("/rest/v1/bgg_catalog_snapshots")) {
        return Response.json([{ id: "00000000-0000-4000-8000-000000000001" }]);
      }
      if (url.pathname.endsWith("/rest/v1/bgg_catalog_items")) {
        return Response.json([
          {
            bgg_id: 239637,
            primary_name: "Space",
            game_rank: null,
            average_rating: 5.7,
            source_fetched_at: "2026-09-03T00:00:00.000Z",
          },
        ]);
      }
      if (url.pathname.endsWith("/rpc/enqueue_bgg_detail_hydration")) {
        return Response.json(1);
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", supabaseFetch);

    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/catalog/games/239637", {
        headers: { "cf-connecting-ip": "203.0.113.10" },
      }),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
        RATE_LIMIT_SECRET: "rate-limit-secret",
      }),
    );

    expect(response.status).toBe(202);
    expect(response.headers.get("retry-after")).toBe("2");
    await expect(response.json()).resolves.toMatchObject({
      status: "hydrating",
      data: { bggId: 239637, primaryName: "Space" },
    });
    expect(paths).toContain("/rest/v1/rpc/enqueue_bgg_detail_hydration");
  });

  it("browses hydrated rated base games and searches the full title index", async () => {
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/rpc/consume_api_rate_limit")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/games")) {
        expect(url.searchParams.get("bgg_rating")).toBe("gt.0");
        expect(url.searchParams.get("game_type")).toBe("eq.boardgame");
        expect(url.searchParams.get("limit")).toBe("120");
        return Response.json([
          { bgg_id: 230802, primary_name: "Azul", game_type: "boardgame" },
        ]);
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

    const browse = await createFreeGateway().fetch(
      new Request("https://static.example/api/catalog/browse"),
      bindings,
    );
    expect(browse.status).toBe(200);
    await expect(browse.json()).resolves.toMatchObject({
      data: {
        games: [{ bggId: 230802, primaryName: "Azul" }],
        expanding: false,
      },
      cache: "indexed",
    });

    const search = await createFreeGateway().fetch(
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

  it("protects deep health and checks Supabase only with the health secret", async () => {
    const supabaseFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        expect(url.pathname).toBe("/rest/v1/account_state_versions");
        expect(init?.method).toBe("HEAD");
        return new Response(null, { status: 200 });
      },
    );
    vi.stubGlobal("fetch", supabaseFetch);
    const bindings = env({
      SUPABASE_URL: "https://preview.supabase.co",
      SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
      HEALTHCHECK_SECRET: "health-secret",
    });

    const unauthorized = await createFreeGateway().fetch(
      new Request("https://static.example/api/health?deep=1"),
      bindings,
    );
    expect(unauthorized.status).toBe(401);
    expect(supabaseFetch).not.toHaveBeenCalled();

    const healthy = await createFreeGateway().fetch(
      new Request("https://static.example/api/health?deep=1", {
        headers: { authorization: "Bearer health-secret" },
      }),
      bindings,
    );
    expect(healthy.status).toBe(200);
    await expect(healthy.json()).resolves.toMatchObject({
      status: "ok",
      dependencies: { database: { status: "ok" } },
    });
    expect(supabaseFetch).toHaveBeenCalledOnce();
  });

  it("loads the current public profile projection with the publishable key", async () => {
    const supabaseFetch = vi.fn(
      async (input: RequestInfo | URL, init?: RequestInit) => {
        const url = new URL(String(input));
        expect(url.pathname).toBe("/rest/v1/rpc/get_public_profile_v6");
        const headers = new Headers(init?.headers);
        expect(headers.get("apikey")).toBe("sb_publishable_test");
        expect(headers.get("authorization")).toBeNull();
        return Response.json(publicProfileProjection());
      },
    );
    vi.stubGlobal("fetch", supabaseFetch);

    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/profiles/shincham"),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_PUBLISHABLE_KEY: "sb_publishable_test",
      }),
    );

    expect(response.status).toBe(200);
    const payload = (await response.json()) as {
      data: Record<string, unknown>;
    };
    expect(payload).toMatchObject({
      data: {
        username: "shincham",
        displayName: "Shin",
        favoriteMechanics: ["Drafting"],
        games: [{ bggId: 230802, title: "Azul" }],
      },
    });
    expect(payload.data).not.toHaveProperty("area");
    expect(payload.data).not.toHaveProperty("openToInvites");
    expect(payload.data).not.toHaveProperty("contactLinks");
    expect(supabaseFetch).toHaveBeenCalledOnce();
  });

  it("queues a missing public share card without a compatibility backend", async () => {
    const userId = "00000000-0000-4000-8000-000000000099";
    const supabaseFetch = vi.fn(async (input: RequestInfo | URL) => {
      const url = new URL(String(input));
      if (url.pathname.endsWith("/rpc/consume_api_rate_limit")) {
        return Response.json(true);
      }
      if (url.pathname.endsWith("/rest/v1/profiles")) {
        return Response.json([{ user_id: userId }]);
      }
      if (url.pathname.endsWith("/rpc/get_profile_social_projection")) {
        return Response.json({
          userId,
          profile: publicProfileProjection(),
        });
      }
      if (url.pathname.endsWith("/rest/v1/profile_social_artifacts")) {
        return Response.json([]);
      }
      if (url.pathname.endsWith("/rpc/ensure_profile_social_artifact_job")) {
        return Response.json({ generation: 2, status: "pending" });
      }
      return new Response(null, { status: 404 });
    });
    vi.stubGlobal("fetch", supabaseFetch);

    const response = await createFreeGateway().fetch(
      new Request("https://static.example/api/profiles/shincham/share-card", {
        headers: { "cf-connecting-ip": "203.0.113.20" },
      }),
      env({
        SUPABASE_URL: "https://preview.supabase.co",
        SUPABASE_SERVICE_ROLE_KEY: "service-role-secret",
        RATE_LIMIT_SECRET: "rate-limit-secret",
        PUBLIC_SITE_URL: "https://static.example",
      }),
    );

    expect(response.status).toBe(202);
    expect(response.headers.get("retry-after")).toBe("10");
    await expect(response.json()).resolves.toMatchObject({
      error: { code: "PROFILE_CARD_PENDING" },
    });
  });
});

function publicProfileProjection() {
  return {
    username: "shincham",
    displayName: "Shin",
    bio: "Board game fan",
    avatarPath: null,
    visibility: "public",
    openToInvites: true,
    playStyles: ["social", "strategic", "cooperative"],
    contactLinks: [],
    publicStats: {
      totalSessions: 12,
      uniqueGames: 4,
      totalDurationMinutes: 720,
      durationRecordedSessions: 10,
    },
    preferences: {
      minPlayers: 2,
      maxPlayers: 4,
      minDurationMinutes: 30,
      maxDurationMinutes: 120,
      favoriteMechanics: ["Drafting"],
      favoriteCategories: ["Strategy"],
    },
    games: [
      {
        bggId: 230802,
        name: "Azul",
        yearPublished: 2017,
        thumbnailUrl: null,
        pinned: true,
        statuses: ["owned"],
      },
    ],
    recentPlays: [],
  };
}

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

it.each([true, false])("rejects self reports before inserting, including stale AAL (%s)", async (aal) => {
  const request = vi.fn(async (input: RequestInfo | URL) => {
    const path = new URL(String(input)).pathname;
    if (path.endsWith("/rpc/consume_api_rate_limit")) return Response.json(true);
    if (path.endsWith("/auth/v1/user")) return Response.json({ id: "owner-id" });
    if (path.endsWith("/rpc/has_sufficient_aal")) return Response.json(aal);
    if (path.endsWith("/rest/v1/profiles")) return Response.json([{ user_id: "owner-id", username: "owner" }]);
    return new Response(null, { status: 500 });
  });
  vi.stubGlobal("fetch", request);
  const response = await createFreeGateway().fetch(new Request("https://static.example/api/reports", {
    method: "POST", headers: { origin: "https://static.example", authorization: "Bearer test-token", "content-type": "application/json" },
    body: JSON.stringify({ username: "owner", reason: "spam", details: "" }),
  }), env({ SUPABASE_URL: "https://preview.supabase.co", SUPABASE_SERVICE_ROLE_KEY: "test-key", RATE_LIMIT_SECRET: "test-limit" }));
  expect(response.status).toBe(400);
  expect(await response.json()).toMatchObject({ error: { code: "REPORT_SELF_NOT_ALLOWED" } });
  expect(request.mock.calls.some(([input]) => String(input).includes("/rest/v1/profile_reports"))).toBe(false);
});
