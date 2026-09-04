// @vitest-environment node

import { describe, expect, it } from "vitest";

import { mapPublicProfileRpc } from "./public-profile.server";

const privateOwnerProjection = {
  username: "shincham",
  displayName: "ShinCham",
  bio: "",
  visibility: "private",
  openToInvites: false,
  playStyles: ["social", "strategic"],
  area: "",
  contactLinks: [],
  preferences: {
    minPlayers: 2,
    maxPlayers: 4,
    minDurationMinutes: 30,
    maxDurationMinutes: 60,
    minComplexity: 1.5,
    maxComplexity: 3,
    favoriteMechanics: ["Tile Placement"],
    favoriteCategories: ["Puzzle"],
  },
  ownedCollectionVisible: true,
  ownedGames: [
    {
      bggId: 13,
      name: "CATAN",
      yearPublished: 1995,
      thumbnailUrl: "https://example.com/catan.jpg",
    },
  ],
  games: [],
  recentPlays: [],
};

describe("mapPublicProfileRpc", () => {
  it("keeps a private projection returned by the owner-aware RPC", () => {
    const mapped = mapPublicProfileRpc(privateOwnerProjection, "shincham");

    expect(mapped?.profile.visibility).toBe("private");
    expect(mapped?.profile.username).toBe("shincham");
    expect(mapped?.profile.playStyles).toEqual(["social", "strategic"]);
    expect(mapped?.profile).not.toHaveProperty("area");
    expect(mapped?.profile).not.toHaveProperty("openToInvites");
    expect(mapped?.profile).not.toHaveProperty("contactLinks");
    expect(mapped?.profile).not.toHaveProperty("ownedGames");
    expect(mapped?.profile).not.toHaveProperty("ownedCollectionVisible");
  });

  it("rejects malformed RPC output", () => {
    expect(
      mapPublicProfileRpc(
        { ...privateOwnerProjection, username: 42 },
        "shincham",
      ),
    ).toBeNull();
  });
});
