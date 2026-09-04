import type { SupabaseClient } from "@supabase/supabase-js";

import {
  ContactLinksSchema,
  parseAccountState,
  type AccountState,
} from "@/modules/account/state";
import type { Database } from "@/types/database.generated";

const DATABASE_TO_UI_STATUS = {
  favorite: "favorite",
  interested: "wantToPlay",
  played: "played",
  owned: "owned",
  want_to_buy: "wantToBuy",
  learning: "learning",
  disliked: "disliked",
} as const;

type QueryResult = {
  data: unknown;
  error: { message: string; code?: string } | null;
};

type ProfileRow = {
  display_name: string;
  username: string;
  bio: string;
  broad_area: string | null;
  time_zone: string;
  experience_level: string;
  play_style: string;
  play_styles: string[];
  open_to_invites: boolean;
  profile_visibility: string;
  contact_links: unknown;
};

type PrivacyRow = {
  area_visibility: string;
  interests_visibility: string;
  play_styles_visibility: string;
  library_visibility: string;
  recent_plays_visibility: string;
  contact_visibility: string;
};

type PreferenceRow = {
  min_players: number;
  max_players: number;
  min_duration_minutes: number;
  max_duration_minutes: number;
  min_complexity: number;
  max_complexity: number;
};

type LibraryRow = {
  personal_rating: number | string | null;
  private_note: string | null;
  pinned: boolean;
  pin_position: number | null;
  created_at: string;
  updated_at: string;
  games: { bgg_id: number } | Array<{ bgg_id: number }>;
  user_game_statuses: Array<{ status: string }>;
};

type ParticipantRow = {
  id: string;
  guest_name: string | null;
  result: string | null;
  is_winner: boolean | null;
  profiles:
    | { username: string; display_name: string }
    | Array<{ username: string; display_name: string }>
    | null;
};

type PlayRow = {
  id: string;
  played_on: string;
  duration_minutes: number | null;
  player_count: number | null;
  broad_location: string | null;
  result_summary: string | null;
  private_note: string | null;
  games: { bgg_id: number } | Array<{ bgg_id: number }>;
  play_participants: ParticipantRow[];
};

type TaxonomyPreferenceRow = {
  preference: string;
  rank_position: number | null;
  taxonomies:
    | { name: string; taxonomy_type: string }
    | Array<{ name: string; taxonomy_type: string }>;
};

type HiddenRow = {
  games: { bgg_id: number } | Array<{ bgg_id: number }>;
};

export class AccountDirectReadError extends Error {
  constructor(
    readonly code: string,
    operation: string,
    readonly databaseMessage: string,
  ) {
    super(`${operation}: ${code} (${databaseMessage})`);
    this.name = "AccountDirectReadError";
  }
}

function assertResult(result: QueryResult, operation: string) {
  if (result.error) {
    throw new AccountDirectReadError(
      result.error.code ?? "DATABASE_ERROR",
      operation,
      result.error.message,
    );
  }
}

function runtimeTimeZone(fallback: string) {
  try {
    return Intl.DateTimeFormat().resolvedOptions().timeZone || fallback;
  } catch {
    return fallback;
  }
}

function one<T>(value: T | T[]): T | undefined {
  return Array.isArray(value) ? value[0] : value;
}

/** Load one account through the signed-in browser JWT and restrictive RLS. */
async function loadAccountStateDirectOnce(
  client: SupabaseClient<Database>,
  userId: string,
): Promise<{ state: AccountState; revision: number }> {
  const results = await Promise.all([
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
    client
      .from("account_state_versions")
      .select("revision")
      .eq("user_id", userId)
      .single(),
  ]);

  const labels = [
    "load profile",
    "load privacy",
    "load preferences",
    "load library",
    "load plays",
    "load taxonomy preferences",
    "load hidden recommendations",
    "load account revision",
  ];
  results.forEach((result, index) =>
    assertResult(result as QueryResult, labels[index]!),
  );

  const profile = results[0].data as ProfileRow | null;
  const privacy = results[1].data as PrivacyRow | null;
  const preferences = results[2].data as PreferenceRow | null;
  const revision = results[7].data as { revision: number } | null;
  if (!profile || !privacy || !preferences || !revision) {
    throw new Error("Account provisioning is incomplete.");
  }

  const rawLinks =
    profile.contact_links &&
    typeof profile.contact_links === "object" &&
    !Array.isArray(profile.contact_links) &&
    "links" in profile.contact_links
      ? profile.contact_links.links
      : [];
  const parsedLinks = ContactLinksSchema.safeParse(rawLinks);
  const taxonomies = (results[5].data ?? []) as TaxonomyPreferenceRow[];
  const preferred = taxonomies.filter((item) => item.preference === "like");
  const taxonomyByType = (type: "mechanic" | "category") =>
    preferred
      .map((item) => one(item.taxonomies))
      .filter((item) => item?.taxonomy_type === type)
      .map((item) => item?.name ?? "")
      .filter(Boolean);

  const state = parseAccountState({
    profile: {
      displayName: profile.display_name,
      username: String(profile.username),
      bio: profile.bio,
      area: profile.broad_area ?? "",
      timeZone: runtimeTimeZone(profile.time_zone),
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
      contactLinks: parsedLinks.success ? parsedLinks.data : [],
      preferredPlayers: [preferences.min_players, preferences.max_players],
      preferredDuration: [
        preferences.min_duration_minutes,
        preferences.max_duration_minutes,
      ],
      preferredComplexity: [
        Number(preferences.min_complexity),
        Number(preferences.max_complexity),
      ],
      favoriteMechanics: taxonomyByType("mechanic"),
      favoriteCategories: taxonomyByType("category"),
    },
    library: ((results[3].data ?? []) as LibraryRow[]).map((entry) => ({
      gameId: Number(one(entry.games)?.bgg_id),
      statuses: entry.user_game_statuses
        .map(
          (item) =>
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
      addedAt: new Date(entry.created_at).toISOString(),
      updatedAt: new Date(entry.updated_at).toISOString(),
    })),
    plays: ((results[4].data ?? []) as PlayRow[]).map((play) => ({
      id: play.id,
      gameId: Number(one(play.games)?.bgg_id),
      playedOn: play.played_on,
      durationMinutes: play.duration_minutes ?? undefined,
      playerCount: play.player_count ?? undefined,
      location: play.broad_location ?? undefined,
      result: play.result_summary ?? undefined,
      note: play.private_note ?? undefined,
      participants: play.play_participants.map((participant) => {
        const member = participant.profiles
          ? one(participant.profiles)
          : undefined;
        return {
          id: participant.id,
          name: member?.display_name ?? participant.guest_name ?? "Player",
          ...(member ? { memberUsername: String(member.username) } : {}),
          ...(participant.result ? { result: participant.result } : {}),
          ...(participant.is_winner ? { isWinner: true } : {}),
        };
      }),
    })),
    hiddenRecommendations: ((results[6].data ?? []) as HiddenRow[]).map(
      (item) => Number(one(item.games)?.bgg_id),
    ),
  });

  return { state, revision: Number(revision.revision) };
}

/**
 * Supabase Auth and PostgREST can disagree by a few seconds immediately after
 * an MFA verification rotates the JWT. Retry only PostgREST's explicit
 * future-issued-token error; every other auth/RLS failure remains fail-closed.
 */
export async function loadAccountStateDirect(
  client: SupabaseClient<Database>,
  userId: string,
  options: { futureJwtRetryDelaysMs?: number[] } = {},
): Promise<{ state: AccountState; revision: number }> {
  const retryDelays = options.futureJwtRetryDelaysMs ?? [750, 1_500];
  for (let attempt = 0; ; attempt += 1) {
    try {
      return await loadAccountStateDirectOnce(client, userId);
    } catch (error) {
      const delay = retryDelays[attempt];
      if (
        !(error instanceof AccountDirectReadError) ||
        error.code !== "PGRST303" ||
        !/\bjwt issued at future\b/i.test(error.databaseMessage) ||
        delay === undefined
      ) {
        throw error;
      }
      await new Promise((resolve) => window.setTimeout(resolve, delay));
    }
  }
}
