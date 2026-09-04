import { describe, expect, it, vi } from "vitest";

import { loadAccountStateDirect } from "./repository.client";

type Result = {
  data: unknown;
  error: { code?: string; message: string } | null;
};

function clientWith(results: Record<string, Result>) {
  return {
    from: vi.fn((table: string) => {
      const result = results[table]!;
      const query = {
        select: vi.fn(),
        eq: vi.fn(),
        single: vi.fn(),
        order: vi.fn(),
        then: Promise.resolve(result).then.bind(Promise.resolve(result)),
      };
      query.select.mockReturnValue(query);
      query.eq.mockReturnValue(query);
      query.single.mockReturnValue(query);
      query.order.mockReturnValue(query);
      return query;
    }),
  };
}

function accountResults(): Record<string, Result> {
  return {
    profiles: {
      data: {
        display_name: "Direct Owner",
        username: "direct_owner",
        bio: "Private account state",
        broad_area: "Bangkok",
        time_zone: "Pacific/Honolulu",
        experience_level: "intermediate",
        play_style: "cooperative",
        play_styles: ["cooperative", "social", "strategic"],
        open_to_invites: true,
        profile_visibility: "public",
        contact_links: {
          links: [{ label: "Group", url: "https://example.test/group" }],
        },
      },
      error: null,
    },
    profile_privacy_settings: {
      data: {
        area_visibility: "members",
        interests_visibility: "members",
        play_styles_visibility: "public",
        library_visibility: "members",
        recent_plays_visibility: "members",
        contact_visibility: "members",
      },
      error: null,
    },
    user_preferences: {
      data: {
        min_players: 2,
        max_players: 5,
        min_duration_minutes: 30,
        max_duration_minutes: 90,
        min_complexity: 1.5,
        max_complexity: 3.5,
      },
      error: null,
    },
    user_games: {
      data: [
        {
          personal_rating: "8.5",
          private_note: "Private note",
          pinned: true,
          pin_position: 1,
          created_at: "2026-08-01T00:00:00.000Z",
          updated_at: "2026-08-02T00:00:00.000Z",
          games: { bgg_id: 230802 },
          user_game_statuses: [{ status: "want_to_buy" }],
        },
      ],
      error: null,
    },
    play_sessions: {
      data: [
        {
          id: "10000000-0000-4000-8000-000000000010",
          played_on: "2026-08-20",
          duration_minutes: 45,
          player_count: 2,
          broad_location: "Bangkok",
          result_summary: "Won",
          private_note: "Close game",
          games: { bgg_id: 230802 },
          play_participants: [
            {
              id: "20000000-0000-4000-8000-000000000010",
              guest_name: null,
              result: "42",
              is_winner: true,
              profiles: {
                username: "table_friend",
                display_name: "Table Friend",
              },
            },
          ],
        },
      ],
      error: null,
    },
    user_taxonomy_preferences: {
      data: [
        {
          preference: "like",
          rank_position: 1,
          taxonomies: { name: "Deck Building", taxonomy_type: "mechanic" },
        },
        {
          preference: "like",
          rank_position: 1,
          taxonomies: { name: "Strategy", taxonomy_type: "category" },
        },
      ],
      error: null,
    },
    user_hidden_recommendations: {
      data: [{ games: { bgg_id: 266192 } }],
      error: null,
    },
    account_state_versions: { data: { revision: 7 }, error: null },
  };
}

describe("browser-direct account repository", () => {
  it("maps only the signed-in owner's RLS rows into account state", async () => {
    const client = clientWith(accountResults());

    const loaded = await loadAccountStateDirect(
      client as never,
      "11111111-1111-4111-8111-111111111111",
    );

    expect(loaded.revision).toBe(7);
    expect(loaded.state.profile).toMatchObject({
      displayName: "Direct Owner",
      timeZone: Intl.DateTimeFormat().resolvedOptions().timeZone,
      showArea: true,
      showLibrary: true,
      favoriteMechanics: ["Deck Building"],
      favoriteCategories: ["Strategy"],
    });
    expect(loaded.state.library[0]).toMatchObject({
      gameId: 230802,
      statuses: ["wantToBuy"],
      personalRating: 8.5,
      note: "Private note",
      pinned: true,
      pinPosition: 1,
    });
    expect(loaded.state.plays[0]?.participants?.[0]).toMatchObject({
      name: "Table Friend",
      memberUsername: "table_friend",
      result: "42",
      isWinner: true,
    });
    expect(loaded.state.hiddenRecommendations).toEqual([266192]);
    expect(client.from.mock.results[5]?.value.select).toHaveBeenCalledWith(
      "preference,rank_position,taxonomies!inner(name,taxonomy_type)",
    );
    expect(client.from.mock.results[5]?.value.order).toHaveBeenCalledWith(
      "rank_position",
      { ascending: true, nullsFirst: false },
    );
    for (const call of client.from.mock.results) {
      expect(call.value.eq).toHaveBeenCalledWith(
        "user_id",
        "11111111-1111-4111-8111-111111111111",
      );
    }
  });

  it("fails closed when any RLS query fails", async () => {
    const results = accountResults();
    results.user_games = {
      data: null,
      error: { code: "42501", message: "permission denied" },
    };

    const client = clientWith(results);
    await expect(
      loadAccountStateDirect(
        client as never,
        "11111111-1111-4111-8111-111111111111",
      ),
    ).rejects.toThrow("load library: 42501");
    expect(client.from).toHaveBeenCalledTimes(8);
  });

  it("retries only PostgREST future-JWT skew after MFA token rotation", async () => {
    const results = accountResults();
    let revisionReads = 0;
    Object.defineProperty(results, "account_state_versions", {
      configurable: true,
      get: () => {
        revisionReads += 1;
        return revisionReads === 1
          ? {
              data: null,
              error: { code: "PGRST303", message: "JWT issued at future" },
            }
          : { data: { revision: 7 }, error: null };
      },
    });

    const loaded = await loadAccountStateDirect(
      clientWith(results) as never,
      "11111111-1111-4111-8111-111111111111",
      { futureJwtRetryDelaysMs: [0] },
    );

    expect(loaded.revision).toBe(7);
    expect(revisionReads).toBe(2);
  });

  it("does not retry unrelated PostgREST JWT validation failures", async () => {
    const results = accountResults();
    let revisionReads = 0;
    Object.defineProperty(results, "account_state_versions", {
      configurable: true,
      get: () => {
        revisionReads += 1;
        return {
          data: null,
          error: { code: "PGRST303", message: "JWT expired" },
        };
      },
    });

    await expect(
      loadAccountStateDirect(
        clientWith(results) as never,
        "11111111-1111-4111-8111-111111111111",
        { futureJwtRetryDelaysMs: [0] },
      ),
    ).rejects.toThrow("load account revision: PGRST303 (JWT expired)");
    expect(revisionReads).toBe(1);
  });
});
