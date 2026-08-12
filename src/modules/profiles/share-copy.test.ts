import { describe, expect, it } from "vitest";

import type { PublicProfileProjection } from "./privacy";
import { buildProfileShareDescription } from "./share-copy";

const BASE_PROFILE: PublicProfileProjection = {
  username: "tablefriend",
  displayName: "Table Friend",
  bio: "",
  visibility: "public",
  openToInvites: false,
  favoriteMechanics: [],
  favoriteCategories: [],
  contactLinks: [],
  games: [],
  ownedGames: [],
  recentPlays: [],
};

describe("buildProfileShareDescription", () => {
  it("prioritizes favorite games without exposing contact links", () => {
    const description = buildProfileShareDescription({
      ...BASE_PROFILE,
      openToInvites: true,
      contactLinks: [
        { label: "Private community", url: "https://example.com/secret" },
      ],
      games: [
        { bggId: 1, title: "Azul", year: 2017, pinned: true },
        { bggId: 2, title: "Wingspan", year: 2019, pinned: true },
      ],
    });

    expect(description).toContain("Azul, Wingspan");
    expect(description).toContain("Open to game invitations");
    expect(description).not.toContain("Private community");
    expect(description).not.toContain("example.com");
  });
});
