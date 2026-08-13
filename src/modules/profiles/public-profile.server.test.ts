// @vitest-environment node

import { describe, expect, it } from "vitest";

import { mapPublicProfileRpc } from "./public-profile.server";

const privateOwnerProjection = {
  username: "shincham",
  displayName: "ShinCham",
  bio: "",
  visibility: "private",
  openToInvites: false,
  playStyle: "mixed",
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
  games: [],
  ownedGames: [],
  ownedCollectionVisible: true,
  recentPlays: [],
};

describe("mapPublicProfileRpc", () => {
  it("keeps a private projection returned by the owner-aware RPC", () => {
    const mapped = mapPublicProfileRpc(privateOwnerProjection, "shincham");

    expect(mapped?.profile.visibility).toBe("private");
    expect(mapped?.profile.username).toBe("shincham");
  });

  it("rejects malformed RPC output", () => {
    expect(
      mapPublicProfileRpc(
        { ...privateOwnerProjection, username: 42 },
        "shincham",
      ),
    ).toBeNull();
  });

  it("maps favorite games regardless of pinning and owned games separately", () => {
    const mapped = mapPublicProfileRpc(
      {
        ...privateOwnerProjection,
        games: [
          {
            bggId: 1,
            name: "Pinned",
            yearPublished: 2020,
            thumbnailUrl: null,
            pinned: true,
            statuses: ["favorite"],
          },
          {
            bggId: 2,
            name: "Favorite only",
            yearPublished: 2021,
            thumbnailUrl: null,
            pinned: false,
            statuses: ["favorite"],
          },
          {
            bggId: 4,
            name: "Pinned but not favorite",
            yearPublished: 2023,
            thumbnailUrl: null,
            pinned: true,
            statuses: ["interested"],
          },
        ],
        ownedGames: [
          {
            bggId: 3,
            name: "Owned",
            yearPublished: 2022,
            thumbnailUrl: null,
          },
        ],
      },
      "shincham",
    );

    expect(mapped?.profile.games.map((game) => game.title)).toEqual([
      "Pinned",
      "Favorite only",
    ]);
    expect(mapped?.profile.ownedGames.map((game) => game.title)).toEqual([
      "Owned",
    ]);
  });
});
