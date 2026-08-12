// @vitest-environment node

import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  from: vi.fn(),
}));

vi.mock("@/lib/supabase/admin.server", () => ({
  createAdminClient: () => ({ from: mocks.from }),
}));

import { GET as getGameSitemap } from "./[page]/route";
import { GET as getGameSitemapIndex } from "./index.xml/route";
import { config as proxyConfig } from "../../proxy";

describe("catalog sitemap routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("builds a sitemap index from the current hydrated game count", async () => {
    mocks.from.mockReturnValue({
      select: vi.fn().mockResolvedValue({ count: 10_001, error: null }),
    });

    const response = await getGameSitemapIndex();
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toContain("application/xml");
    expect(body).toContain("/game-sitemaps/1");
    expect(body).toContain("/game-sitemaps/2");
    expect(body).not.toContain("/game-sitemaps/3");
  });

  it("returns hydrated game URLs and source timestamps", async () => {
    const chain = {
      select: vi.fn(),
      order: vi.fn(),
      range: vi.fn().mockResolvedValue({
        data: [
          { bgg_id: 230802, source_fetched_at: "2026-08-12T00:00:00Z" },
          { bgg_id: 295947, source_fetched_at: "2026-08-12T01:00:00Z" },
        ],
        error: null,
      }),
    };
    chain.select.mockReturnValue(chain);
    chain.order.mockReturnValue(chain);
    mocks.from.mockReturnValue(chain);

    const response = await getGameSitemap(
      new Request("https://boardgame-taste.vercel.app/game-sitemaps/1"),
      { params: Promise.resolve({ page: "1" }) },
    );
    const body = await response.text();

    expect(response.status).toBe(200);
    expect(body).toContain("/en/games/230802");
    expect(body).toContain("/en/games/295947");
    expect(body).toContain("2026-08-12T00:00:00Z");
  });

  it("rejects sitemap page numbers outside the supported range", async () => {
    const response = await getGameSitemap(
      new Request("https://boardgame-taste.vercel.app/game-sitemaps/101"),
      { params: Promise.resolve({ page: "101" }) },
    );

    expect(response.status).toBe(404);
    expect(mocks.from).not.toHaveBeenCalled();
  });

  it("keeps child sitemap routes outside the locale proxy", () => {
    expect(proxyConfig.matcher[0]).toContain("game-sitemaps");
  });
});
