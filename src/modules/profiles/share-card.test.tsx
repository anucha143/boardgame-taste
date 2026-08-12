// @vitest-environment node

import { ImageResponse } from "next/og";
import { createElement } from "react";
import sharp from "sharp";
import { describe, expect, it } from "vitest";

import { ProfileShareCard } from "./share-card";

describe("ProfileShareCard", () => {
  it("renders with a normalized avatar image", async () => {
    const png = await sharp({
      create: {
        width: 2,
        height: 2,
        channels: 4,
        background: { r: 17, g: 111, b: 92, alpha: 1 },
      },
    })
      .png()
      .toBuffer();
    const profile = {
      username: "tablefriend",
      displayName: "Table Friend",
      bio: "A calm table and a clever game.",
      visibility: "public" as const,
      openToInvites: false,
      favoriteMechanics: ["Hand Management"],
      favoriteCategories: ["Fantasy"],
      contactLinks: [],
      games: [],
      ownedGames: [],
      recentPlays: [],
      avatarUrl: undefined,
    };
    const response = new ImageResponse(
      createElement(ProfileShareCard, {
        profile,
        images: {
          avatar: `data:image/png;base64,${png.toString("base64")}`,
          covers: [],
        },
        canonicalProfile: "boardgame-taste.vercel.app/en/u/tablefriend",
      }),
      { width: 1080, height: 1350 },
    );

    expect(response.status).toBe(200);
    expect(response.headers.get("content-type")).toBe("image/png");
    expect((await response.arrayBuffer()).byteLength).toBeGreaterThan(0);
  });
});
