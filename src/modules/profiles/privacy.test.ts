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

  it("never includes personal notes, rating, result, duration or player count", () => {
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
    expect(serialized).not.toContain("999");
    expect(serialized).not.toContain("42");
    expect(projected).not.toHaveProperty("personalRating");
  });

  it("respects field-level area and recent-play visibility", () => {
    const projected = projectPublicProfile(
      { ...INITIAL_PROFILE, showArea: false, showRecentPlays: false },
      INITIAL_LIBRARY,
      INITIAL_PLAYS,
    );
    expect(projected).not.toHaveProperty("area");
    expect(projected?.recentPlays).toEqual([]);
  });
});
