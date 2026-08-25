// @vitest-environment node

import { describe, expect, it } from "vitest";

import type { PublicProfileProjection } from "./privacy";
import { profileSocialProjectionHash } from "./social-artifact.server";

const PROFILE: PublicProfileProjection = {
  username: "tablefriend",
  displayName: "Table Friend",
  avatarUrl: "https://private.example/first-signed-url",
  bio: "Co-op games and clever card play.",
  visibility: "public",
  openToInvites: true,
  favoriteMechanics: ["Deck Building"],
  favoriteCategories: ["Strategy"],
  contactLinks: [],
  games: [
    {
      bggId: 1,
      title: "A Game",
      year: 2024,
      thumbnailUrl: "https://images.example/first.jpg",
      pinned: true,
    },
  ],
  recentPlays: [],
};

describe("profile social artifact projection hash", () => {
  it("ignores expiring avatar and remote thumbnail URLs", () => {
    const changedUrls: PublicProfileProjection = {
      ...PROFILE,
      avatarUrl: "https://private.example/second-signed-url",
      games: [
        {
          ...PROFILE.games[0]!,
          thumbnailUrl: "https://images.example/second.jpg",
        },
      ],
    };

    expect(
      profileSocialProjectionHash(PROFILE, "https://boardgametaste.example"),
    ).toBe(
      profileSocialProjectionHash(
        changedUrls,
        "https://boardgametaste.example",
      ),
    );
  });

  it("changes when visible content or the canonical origin changes", () => {
    const baseline = profileSocialProjectionHash(
      PROFILE,
      "https://boardgametaste.example",
    );

    expect(
      profileSocialProjectionHash(
        { ...PROFILE, bio: "Changed public bio" },
        "https://boardgametaste.example",
      ),
    ).not.toBe(baseline);
    expect(
      profileSocialProjectionHash(PROFILE, "https://staging.example"),
    ).not.toBe(baseline);
    expect(
      profileSocialProjectionHash(
        {
          ...PROFILE,
          games: [{ ...PROFILE.games[0]!, title: "Corrected title" }],
        },
        "https://boardgametaste.example",
      ),
    ).not.toBe(baseline);
    expect(
      profileSocialProjectionHash(
        { ...PROFILE, games: [{ ...PROFILE.games[0]!, year: 2025 }] },
        "https://boardgametaste.example",
      ),
    ).not.toBe(baseline);
  });
});
