import { describe, expect, it } from "vitest";

import {
  INITIAL_LIBRARY,
  INITIAL_PLAYS,
  INITIAL_PROFILE,
} from "@/modules/demo/data";
import { projectPublicProfile } from "./privacy";

describe("projectPublicProfile", () => {
  it("returns no data for a private profile", () => {
    expect(
      projectPublicProfile(
        { ...INITIAL_PROFILE, visibility: "private" },
        INITIAL_LIBRARY,
        INITIAL_PLAYS,
      ),
    ).toBeNull();
  });

  it("never includes personal notes, rating, results, or per-session details", () => {
    const projected = projectPublicProfile(
      INITIAL_PROFILE,
      [
        {
          ...INITIAL_LIBRARY[0]!,
          note: "private library note",
          personalRating: 10,
        },
      ],
      [
        {
          ...INITIAL_PLAYS[0]!,
          note: "private play note",
          result: "private result",
          durationMinutes: 999,
          playerCount: 42,
        },
      ],
    );
    const serialized = JSON.stringify(projected);
    expect(serialized).not.toContain("private");
    expect(projected).not.toHaveProperty("personalRating");
    expect(projected?.recentPlays[0]).not.toHaveProperty("durationMinutes");
    expect(projected?.recentPlays[0]).not.toHaveProperty("playerCount");
    expect(projected?.recentPlays[0]).not.toHaveProperty("result");
    expect(projected?.publicStats?.totalDurationMinutes).toBe(999);
  });

  it("respects independent field-group visibility", () => {
    const projected = projectPublicProfile(
      {
        ...INITIAL_PROFILE,
        showArea: false,
        showInterests: false,
        showPlayStyles: false,
        showLibrary: false,
        showRecentPlays: false,
      },
      INITIAL_LIBRARY,
      INITIAL_PLAYS,
    );
    expect(projected).not.toHaveProperty("area");
    expect(projected).not.toHaveProperty("playStyles");
    expect(projected).not.toHaveProperty("preferredPlayers");
    expect(projected?.favoriteMechanics).toEqual([]);
    expect(projected?.favoriteCategories).toEqual([]);
    expect(projected?.games).toEqual([]);
    expect(projected?.recentPlays).toEqual([]);
    expect(projected).not.toHaveProperty("publicStats");
  });

  it("controls top play styles independently from other interests", () => {
    const projected = projectPublicProfile(
      {
        ...INITIAL_PROFILE,
        playStyles: ["social", "cooperative", "strategic"],
        showPlayStyles: true,
        showInterests: false,
      },
      INITIAL_LIBRARY,
      INITIAL_PLAYS,
    );

    expect(projected?.playStyles).toEqual([
      "social",
      "cooperative",
      "strategic",
    ]);
    expect(projected?.favoriteMechanics).toEqual([]);
    expect(projected).not.toHaveProperty("preferredPlayers");
  });

  it("omits retired location, invitation, and contact fields", () => {
    const projected = projectPublicProfile(
      {
        ...INITIAL_PROFILE,
        area: "Bangkok",
        openToInvites: true,
        showArea: true,
        showContactLinks: true,
        contactLinks: [{ label: "Group", url: "https://example.test/group" }],
      },
      INITIAL_LIBRARY,
      INITIAL_PLAYS,
    );

    expect(projected).not.toHaveProperty("area");
    expect(projected).not.toHaveProperty("openToInvites");
    expect(projected).not.toHaveProperty("contactLinks");
  });
});
