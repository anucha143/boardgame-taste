// @vitest-environment node

import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  consumeRateLimit: vi.fn(),
  loadPublicProfile: vi.fn(),
  imageResponse: vi.fn(),
}));

vi.mock("@/lib/rate-limit.server", () => ({
  consumeRateLimit: mocks.consumeRateLimit,
}));
vi.mock("@/modules/profiles/public-profile.server", () => ({
  loadPublicProfile: mocks.loadPublicProfile,
}));
vi.mock("next/og", () => ({
  ImageResponse: function MockImageResponse(
    element: unknown,
    options: unknown,
  ) {
    mocks.imageResponse(element, options);
    return new Response("png", {
      status: 200,
      headers: { "content-type": "image/png" },
    });
  },
}));

import { GET } from "./route";

const PROFILE = {
  username: "tablefriend",
  displayName: "Table Friend",
  bio: "",
  visibility: "public" as const,
  openToInvites: false,
  favoriteMechanics: [],
  favoriteCategories: [],
  contactLinks: [],
  games: [],
  ownedGames: [],
  recentPlays: [],
  avatarUrl: "https://cf.geekdo-images.com/avatar.png",
};

function request() {
  return new NextRequest(
    "https://boardgame-taste.vercel.app/api/profiles/tablefriend/share-card",
  );
}

function context() {
  return { params: Promise.resolve({ username: "tablefriend" }) };
}

describe("GET /api/profiles/[username]/share-card", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.consumeRateLimit.mockResolvedValue(true);
    mocks.loadPublicProfile.mockResolvedValue(PROFILE);
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("throttles rendering before profile or remote-image work begins", async () => {
    mocks.consumeRateLimit.mockResolvedValue(false);
    const fetchMock = vi.fn();
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(request(), context());

    expect(response.status).toBe(429);
    expect(response.headers.get("retry-after")).toBe("600");
    expect(mocks.loadPublicProfile).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects oversized remote images before buffering them", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      new Response(new Uint8Array([1]), {
        headers: {
          "content-type": "image/png",
          "content-length": String(4 * 1024 * 1024 + 1),
        },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const response = await GET(request(), context());

    expect(response.status).toBe(200);
    expect(fetchMock).toHaveBeenCalledWith(
      PROFILE.avatarUrl,
      expect.objectContaining({
        cache: "no-store",
        redirect: "error",
        signal: expect.any(AbortSignal),
      }),
    );
    const element = mocks.imageResponse.mock.calls[0]?.[0] as {
      props: { images: { avatar?: string }; canonicalProfile: string };
    };
    expect(element.props.images.avatar).toBeUndefined();
    expect(element.props.canonicalProfile).toBe(
      "boardgame-taste.vercel.app/en/u/tablefriend",
    );
  });

  it("cancels a chunked response as soon as it crosses the byte limit", async () => {
    const cancel = vi.fn();
    const body = new ReadableStream<Uint8Array>({
      start(controller) {
        controller.enqueue(new Uint8Array(3 * 1024 * 1024));
        controller.enqueue(new Uint8Array(2 * 1024 * 1024));
      },
      cancel,
    });
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(body, {
          headers: { "content-type": "image/webp" },
        }),
      ),
    );

    await GET(request(), context());

    expect(cancel).toHaveBeenCalledOnce();
    const element = mocks.imageResponse.mock.calls[0]?.[0] as {
      props: { images: { avatar?: string } };
    };
    expect(element.props.images.avatar).toBeUndefined();
  });

  it("embeds a bounded allowlisted image as a data URL", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(new Uint8Array([1, 2, 3]), {
          headers: { "content-type": "image/jpeg" },
        }),
      ),
    );

    await GET(request(), context());

    const element = mocks.imageResponse.mock.calls[0]?.[0] as {
      props: { images: { avatar?: string } };
    };
    expect(element.props.images.avatar).toBe("data:image/jpeg;base64,AQID");
  });

  it("normalizes private WebP avatars for the card renderer", async () => {
    const webp = await sharp({
      create: {
        width: 2,
        height: 2,
        channels: 4,
        background: { r: 17, g: 111, b: 92, alpha: 1 },
      },
    })
      .webp()
      .toBuffer();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(webp, {
          headers: { "content-type": "image/webp" },
        }),
      ),
    );

    await GET(request(), context());

    const element = mocks.imageResponse.mock.calls[0]?.[0] as {
      props: { images: { avatar?: string } };
    };
    expect(element.props.images.avatar).toMatch(/^data:image\/png;base64,/);
  });
});
