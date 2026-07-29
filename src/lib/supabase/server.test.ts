import { NextRequest, NextResponse } from "next/server";
import { afterEach, describe, expect, it, vi } from "vitest";

import { createRouteClient } from "./server";

describe("Supabase route client", () => {
  const originalUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const originalKey = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  afterEach(() => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalUrl;
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = originalKey;
    vi.unstubAllGlobals();
  });

  it("copies the PKCE verifier and private cache headers to the returned response", async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = "https://example.supabase.co";
    process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY = "test-publishable-key";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response("{}", {
          status: 200,
          headers: { "content-type": "application/json" },
        }),
      ),
    );

    const request = new NextRequest(
      "https://boardgame-taste.vercel.app/api/auth/magic-link",
    );
    const routeClient = createRouteClient(request);
    expect(routeClient).not.toBeNull();

    await routeClient!.client.auth.signInWithOtp({
      email: "player@example.com",
      options: {
        emailRedirectTo: "https://boardgame-taste.vercel.app/en/auth/callback",
      },
    });
    const response = routeClient!.applyTo(NextResponse.json({ ok: true }));

    expect(
      response.cookies
        .getAll()
        .some((cookie) => cookie.name.includes("code-verifier")),
    ).toBe(true);
    expect(response.headers.get("cache-control")).toContain("private");
    expect(response.headers.get("cache-control")).toContain("no-store");
  });
});
