import type { SupabaseClient } from "@supabase/supabase-js";

import { assertServerOnly } from "@/modules/catalog/server-only-guard";
import {
  CATALOG_HYDRATION_BATCH_SIZE,
  enqueueCatalogDetailHydration,
} from "@/modules/catalog/hydration-queue.server";
import { getCatalogService } from "@/modules/catalog/runtime.server";
import type { CatalogGameDetail } from "@/modules/catalog/dto";
import type { AccountState } from "@/modules/account/state";
import { ContactLinksSchema, parseAccountState } from "@/modules/account/state";
import type { Database } from "@/types/database.generated";
import { DEMO_GAMES } from "@/modules/demo/data";

assertServerOnly("account/repository.server");

const DATABASE_TO_UI_STATUS = {
  favorite: "favorite",
  interested: "wantToPlay",
  played: "played",
  owned: "owned",
  want_to_buy: "wantToBuy",
  learning: "learning",
  disliked: "disliked",
} as const;

type AdminClient = SupabaseClient<Database>;

function toCanonicalIsoDateTime(value: string) {
  return new Date(value).toISOString();
}

function assertResult(
  result: { error: { message: string; code?: string } | null },
  operation: string,
) {
  if (result.error) {
    throw new Error(
      `${operation}: ${result.error.code ?? "DATABASE_ERROR"}: ${result.error.message}`,
    );
  }
}

async function persistTaxonomies(
  admin: AdminClient,
  gameId: string,
  detail: CatalogGameDetail,
) {
  const items = [
    ...detail.categories.map((item) => ({
      ...item,
      taxonomyType: "category" as const,
    })),
    ...detail.mechanics.map((item) => ({
      ...item,
      taxonomyType: "mechanic" as const,
    })),
  ];
  if (items.length === 0) return;

  const upsert = await admin
    .from("taxonomies")
    .upsert(
      items.map((item) => ({
        bgg_id: item.bggId,
        taxonomy_type: item.taxonomyType,
        name: item.name,
      })),
      { onConflict: "taxonomy_type,bgg_id" },
    )
    .select("id,bgg_id,taxonomy_type");
  assertResult(upsert, "persist catalog taxonomies");

  const replace = await admin
    .from("game_taxonomies")
    .delete()
    .eq("game_id", gameId);
  assertResult(replace, "replace game taxonomies");

  const links = (upsert.data ?? []).map((taxonomy) => ({
    game_id: gameId,
    taxonomy_id: taxonomy.id as string,
  }));
  if (links.length > 0) {
    const insert = await admin.from("game_taxonomies").upsert(links, {
      onConflict: "game_id,taxonomy_id",
      ignoreDuplicates: true,
    });
    assertResult(insert, "link game taxonomies");
  }
}

async function persistCatalogGame(
  admin: AdminClient,
  detail: CatalogGameDetail,
): Promise<string> {
  const fetchedAt = new Date();
  const upsert = await admin
    .from("games")
    .upsert(
      {
        bgg_id: detail.bggId,
        game_type: detail.type,
        primary_name: detail.primaryName,
        year_published: detail.yearPublished,
        description: detail.description,
        thumbnail_url: detail.thumbnailUrl,
        image_url: detail.imageUrl,
        min_players: detail.minPlayers,
        max_players: detail.maxPlayers,
        min_playtime_minutes: detail.minPlaytimeMinutes,
        max_playtime_minutes: detail.maxPlaytimeMinutes,
        min_age: detail.minAge,
        bgg_rating: detail.bggRating,
        bayes_rating: detail.bayesRating,
        complexity_weight: detail.complexityWeight,
        source_fetched_at: fetchedAt.toISOString(),
        fresh_until: new Date(
          fetchedAt.getTime() + 7 * 86_400_000,
        ).toISOString(),
        stale_until: new Date(
          fetchedAt.getTime() + 30 * 86_400_000,
        ).toISOString(),
      },
      { onConflict: "bgg_id" },
    )
    .select("id")
    .single();
  assertResult(upsert, "persist catalog game");
  const gameId = upsert.data?.id as string | undefined;
  if (!gameId) throw new Error("persist catalog game: missing game id");

  const names = [
    { game_id: gameId, name: detail.primaryName, name_type: "primary" },
    ...detail.alternateNames.map((name) => ({
      game_id: gameId,
      name,
      name_type: "alternate",
    })),
  ];
  const namesResult = await admin.from("game_names").upsert(names, {
    onConflict: "game_id,name,name_type",
    ignoreDuplicates: true,
  });
  assertResult(namesResult, "persist game names");
  await persistTaxonomies(admin, gameId, detail);
  return gameId;
}

async function ensureCatalogGames(
  admin: AdminClient,
  bggIds: number[],
): Promise<Map<number, string>> {
  const uniqueIds = [...new Set(bggIds)];
  if (uniqueIds.length === 0) return new Map();

  const existing = await admin
    .from("games")
    .select("id,bgg_id")
    .in("bgg_id", uniqueIds);
  assertResult(existing, "load catalog game ids");
  const result = new Map<number, string>(
    (existing.data ?? []).map((game) => [
      Number(game.bgg_id),
      game.id as string,
    ]),
  );
  const missing = uniqueIds.filter((bggId) => !result.has(bggId));
  if (missing.length > 50) {
    throw new Error("Too many uncached catalog games in one update.");
  }

  for (
    let offset = 0;
    offset < missing.length;
    offset += CATALOG_HYDRATION_BATCH_SIZE
  ) {
    const batch = missing.slice(offset, offset + CATALOG_HYDRATION_BATCH_SIZE);
    await enqueueCatalogDetailHydration(admin, batch, "library");
    const details = await getCatalogService().getGames(
      batch.map((bggId) => ({ bggId })),
    );
    const detailById = new Map(details.map((detail) => [detail.bggId, detail]));
    for (const bggId of batch) {
      const detail = detailById.get(bggId);
      if (!detail) throw new Error("Catalog game detail is unavailable.");
      result.set(bggId, await persistCatalogGame(admin, detail));
    }
  }
  return result;
}

async function ensurePreferenceTaxonomies(
  admin: AdminClient,
  state: AccountState,
) {
  const selected = [
    ...state.profile.favoriteMechanics.map((name) => ({
      name,
      taxonomyType: "mechanic" as const,
    })),
    ...state.profile.favoriteCategories.map((name) => ({
      name,
      taxonomyType: "category" as const,
    })),
  ].filter(
    (item, index, all) =>
      all.findIndex(
        (candidate) =>
          candidate.taxonomyType === item.taxonomyType &&
          candidate.name === item.name,
      ) === index,
  );
  if (selected.length === 0) return;

  async function missingSelections() {
    const names = [...new Set(selected.map((item) => item.name))];
    const existing = await admin
      .from("taxonomies")
      .select("name,taxonomy_type")
      .in("name", names);
    assertResult(existing, "load preference taxonomies");
    return selected.filter(
      (selection) =>
        !(existing.data ?? []).some(
          (taxonomy) =>
            taxonomy.taxonomy_type === selection.taxonomyType &&
            taxonomy.name === selection.name,
        ),
    );
  }

  let missing = await missingSelections();
  if (missing.length > 0) {
    const sourceIds = DEMO_GAMES.filter((game) =>
      missing.some((selection) =>
        selection.taxonomyType === "mechanic"
          ? game.mechanics.includes(selection.name)
          : game.categories.includes(selection.name),
      ),
    ).map((game) => game.bggId);
    for (const bggId of sourceIds) {
      const response = await getCatalogService().getGame({ bggId });
      await persistCatalogGame(admin, response.data);
    }
    missing = await missingSelections();
  }
  if (missing.length > 0) {
    throw new Error("One or more selected game preferences are unavailable.");
  }
}

export async function loadAccountState(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<AccountState> {
  const [
    profileResult,
    privacyResult,
    preferencesResult,
    libraryResult,
    playsResult,
    taxonomyResult,
    hiddenResult,
  ] = await Promise.all([
    client.from("profiles").select("*").eq("user_id", userId).single(),
    client
      .from("profile_privacy_settings")
      .select("*")
      .eq("user_id", userId)
      .single(),
    client.from("user_preferences").select("*").eq("user_id", userId).single(),
    client
      .from("user_games")
      .select(
        "personal_rating,private_note,pinned,pin_position,created_at,updated_at,games!inner(bgg_id),user_game_statuses(status)",
      )
      .eq("user_id", userId)
      .order("created_at", { ascending: false }),
    client
      .from("play_sessions")
      .select(
        "id,played_on,duration_minutes,player_count,broad_location,result_summary,private_note,games!inner(bgg_id),play_participants(id,guest_name,result,is_winner,profiles(username,display_name))",
      )
      .eq("user_id", userId)
      .order("played_on", { ascending: false })
      .order("created_at", { ascending: false }),
    client
      .from("user_taxonomy_preferences")
      .select("preference,rank_position,taxonomies!inner(name,taxonomy_type)")
      .eq("user_id", userId)
      .order("rank_position", { ascending: true, nullsFirst: false }),
    client
      .from("user_hidden_recommendations")
      .select("games!inner(bgg_id)")
      .eq("user_id", userId),
  ]);

  for (const [operation, result] of [
    ["load profile", profileResult],
    ["load privacy", privacyResult],
    ["load preferences", preferencesResult],
    ["load library", libraryResult],
    ["load plays", playsResult],
    ["load taxonomy preferences", taxonomyResult],
    ["load hidden recommendations", hiddenResult],
  ] as const) {
    assertResult(result, operation);
  }

  const profile = profileResult.data;
  const privacy = privacyResult.data;
  const preferences = preferencesResult.data;
  if (!profile || !privacy || !preferences) {
    throw new Error("Account provisioning is incomplete.");
  }
  const rawContactLinks =
    profile.contact_links &&
    typeof profile.contact_links === "object" &&
    !Array.isArray(profile.contact_links) &&
    "links" in profile.contact_links
      ? profile.contact_links.links
      : [];
  const parsedContactLinks = ContactLinksSchema.safeParse(rawContactLinks);

  const preferredTaxonomies = (taxonomyResult.data ?? []).filter(
    (item) => item.preference === "like",
  );
  const taxonomyByType = (type: "mechanic" | "category") =>
    preferredTaxonomies
      .filter((item) => {
        const taxonomy = Array.isArray(item.taxonomies)
          ? item.taxonomies[0]
          : item.taxonomies;
        return taxonomy?.taxonomy_type === type;
      })
      .map((item) => {
        const taxonomy = Array.isArray(item.taxonomies)
          ? item.taxonomies[0]
          : item.taxonomies;
        return String(taxonomy?.name ?? "");
      })
      .filter(Boolean);

  return parseAccountState({
    profile: {
      displayName: profile.display_name,
      username: String(profile.username),
      bio: profile.bio,
      area: profile.broad_area ?? "",
      timeZone: profile.time_zone,
      experience: profile.experience_level,
      playStyle: profile.play_style,
      playStyles: profile.play_styles,
      openToInvites: profile.open_to_invites,
      visibility: profile.profile_visibility,
      showArea: privacy.area_visibility !== "private",
      showInterests: privacy.interests_visibility !== "private",
      showPlayStyles: privacy.play_styles_visibility !== "private",
      showLibrary: privacy.library_visibility !== "private",
      showRecentPlays: privacy.recent_plays_visibility !== "private",
      showContactLinks: privacy.contact_visibility !== "private",
      contactLinks: parsedContactLinks.success ? parsedContactLinks.data : [],
      preferredPlayers: [
        Number(preferences.min_players),
        Number(preferences.max_players),
      ],
      preferredDuration: [
        Number(preferences.min_duration_minutes),
        Number(preferences.max_duration_minutes),
      ],
      preferredComplexity: [
        Number(preferences.min_complexity),
        Number(preferences.max_complexity),
      ],
      favoriteMechanics: taxonomyByType("mechanic"),
      favoriteCategories: taxonomyByType("category"),
    },
    library: (libraryResult.data ?? []).map((entry) => {
      const game = Array.isArray(entry.games) ? entry.games[0] : entry.games;
      return {
        gameId: Number(game?.bgg_id),
        statuses: (entry.user_game_statuses ?? [])
          .map(
            (item: { status: string }) =>
              DATABASE_TO_UI_STATUS[
                item.status as keyof typeof DATABASE_TO_UI_STATUS
              ],
          )
          .filter(Boolean),
        personalRating:
          entry.personal_rating === null
            ? undefined
            : Number(entry.personal_rating),
        note: entry.private_note ?? undefined,
        pinned: entry.pinned || undefined,
        pinPosition: entry.pin_position ?? undefined,
        addedAt: toCanonicalIsoDateTime(entry.created_at),
        updatedAt: toCanonicalIsoDateTime(entry.updated_at),
      };
    }),
    plays: (playsResult.data ?? []).map((play) => {
      const game = Array.isArray(play.games) ? play.games[0] : play.games;
      return {
        id: play.id,
        gameId: Number(game?.bgg_id),
        playedOn: play.played_on,
        durationMinutes: play.duration_minutes ?? undefined,
        playerCount: play.player_count ?? undefined,
        location: play.broad_location ?? undefined,
        result: play.result_summary ?? undefined,
        note: play.private_note ?? undefined,
        participants: (play.play_participants ?? []).map(
          (participant: {
            id: string;
            guest_name: string | null;
            result: string | null;
            is_winner: boolean | null;
            profiles:
              | { username: string; display_name: string }
              | Array<{ username: string; display_name: string }>
              | null;
          }) => {
            const member = Array.isArray(participant.profiles)
              ? participant.profiles[0]
              : participant.profiles;
            return {
              id: participant.id,
              name: member?.display_name ?? participant.guest_name ?? "Player",
              ...(member ? { memberUsername: String(member.username) } : {}),
              ...(participant.result ? { result: participant.result } : {}),
              ...(participant.is_winner ? { isWinner: true } : {}),
            };
          },
        ),
      };
    }),
    hiddenRecommendations: (hiddenResult.data ?? []).map((item) => {
      const game = Array.isArray(item.games) ? item.games[0] : item.games;
      return Number(game?.bgg_id);
    }),
  });
}

export async function prepareAccountStateCatalog(
  admin: AdminClient,
  state: AccountState,
) {
  await ensureCatalogGames(admin, [
    ...state.library.map((entry) => entry.gameId),
    ...state.plays.map((play) => play.gameId),
    ...state.hiddenRecommendations,
  ]);
  await ensurePreferenceTaxonomies(admin, state);
}

export async function prepareAccountPreferenceTaxonomies(
  admin: AdminClient,
  preferences: Pick<
    AccountState["profile"],
    "favoriteMechanics" | "favoriteCategories"
  >,
) {
  await ensurePreferenceTaxonomies(admin, {
    library: [],
    plays: [],
    hiddenRecommendations: [],
    profile: {
      displayName: "Catalog preparation",
      username: "catalog_preparation",
      bio: "",
      area: "",
      timeZone: "UTC",
      experience: "unspecified",
      playStyle: "unspecified",
      playStyles: [],
      openToInvites: false,
      visibility: "private",
      showArea: false,
      showInterests: false,
      showPlayStyles: false,
      showLibrary: false,
      showRecentPlays: false,
      showContactLinks: false,
      contactLinks: [],
      preferredPlayers: [2, 4],
      preferredDuration: [30, 60],
      preferredComplexity: [1.5, 3],
      ...preferences,
    },
  });
}
