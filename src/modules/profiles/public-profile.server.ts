import { cache } from "react";
import { z } from "zod";

import {
  createClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { logger } from "@/lib/logger";
import {
  getFreshAuthenticatorAssurance,
  requiresMfa,
} from "@/modules/auth/mfa";
import { assertServerOnly } from "@/modules/catalog/server-only-guard";
import {
  INITIAL_LIBRARY,
  INITIAL_PLAYS,
  INITIAL_PROFILE,
} from "@/modules/demo/data";

import { projectPublicProfile, type PublicProfileProjection } from "./privacy";

assertServerOnly("profiles/public-profile.server");

const PreferenceSchema = z
  .object({
    minPlayers: z.coerce.number().int().min(1),
    maxPlayers: z.coerce.number().int().min(1),
    minDurationMinutes: z.coerce.number().int().min(1),
    maxDurationMinutes: z.coerce.number().int().min(1),
    minComplexity: z.coerce.number().min(0).max(5),
    maxComplexity: z.coerce.number().min(0).max(5),
    favoriteMechanics: z.array(z.string()),
    favoriteCategories: z.array(z.string()),
  })
  .strict();

const PublicProfileRpcSchema = z
  .object({
    username: z.string(),
    displayName: z.string(),
    bio: z.string(),
    avatarPath: z.string().nullable().optional(),
    visibility: z.enum(["public", "unlisted", "private"]),
    openToInvites: z.boolean(),
    playStyle: z
      .enum(["unspecified", "casual", "competitive", "cooperative", "mixed"])
      .optional(),
    area: z.string().optional(),
    contactLinks: z
      .array(
        z
          .object({
            label: z.string(),
            url: z.url(),
          })
          .strict(),
      )
      .max(5),
    publicStats: z
      .object({
        totalSessions: z.coerce.number().int().nonnegative(),
        uniqueGames: z.coerce.number().int().nonnegative(),
        totalDurationMinutes: z.coerce.number().int().nonnegative(),
        durationRecordedSessions: z.coerce.number().int().nonnegative(),
      })
      .strict()
      .optional(),
    preferences: PreferenceSchema.optional(),
    games: z.array(
      z
        .object({
          bggId: z.coerce.number().int().positive(),
          name: z.string(),
          yearPublished: z.coerce.number().int().nullable(),
          thumbnailUrl: z.string().nullable().optional(),
          pinned: z.boolean(),
          statuses: z.array(z.string()),
        })
        .strict(),
    ),
    ownedGames: z.array(
      z
        .object({
          bggId: z.coerce.number().int().positive(),
          name: z.string(),
          yearPublished: z.coerce.number().int().nullable(),
          thumbnailUrl: z.string().nullable().optional(),
        })
        .strict(),
    ),
    ownedCollectionVisible: z.boolean(),
    recentPlays: z.array(
      z
        .object({
          id: z.string(),
          bggId: z.coerce.number().int().positive(),
          gameName: z.string(),
          playedOn: z.string(),
        })
        .strict(),
    ),
  })
  .strict();

export function mapPublicProfileRpc(
  input: unknown,
  username: string,
): { profile: PublicProfileProjection; avatarPath?: string } | null {
  const parsed = PublicProfileRpcSchema.safeParse(input);
  if (!parsed.success) {
    logger.error("profile.public.invalid_projection", {
      username,
      issues: parsed.error.issues
        .map((issue) => `${issue.path.join(".")}:${issue.code}`)
        .join(","),
    });
    return null;
  }
  const profile = parsed.data;
  const visibility = profile.visibility;
  const preferences = profile.preferences;
  return {
    ...(profile.avatarPath ? { avatarPath: profile.avatarPath } : {}),
    profile: {
      username: profile.username,
      displayName: profile.displayName,
      bio: profile.bio,
      visibility,
      ...(profile.area ? { area: profile.area } : {}),
      openToInvites: profile.openToInvites,
      ...(profile.playStyle && profile.playStyle !== "unspecified"
        ? { playStyle: profile.playStyle }
        : {}),
      ...(preferences
        ? {
            preferredPlayers: [
              preferences.minPlayers,
              preferences.maxPlayers,
            ] as [number, number],
            preferredDuration: [
              preferences.minDurationMinutes,
              preferences.maxDurationMinutes,
            ] as [number, number],
          }
        : {}),
      favoriteMechanics: preferences?.favoriteMechanics ?? [],
      favoriteCategories: preferences?.favoriteCategories ?? [],
      contactLinks: profile.contactLinks,
      ...(profile.publicStats ? { publicStats: profile.publicStats } : {}),
      games: profile.games
        .filter((game) => game.statuses.includes("favorite"))
        .map((game) => ({
          bggId: game.bggId,
          title: game.name,
          year: game.yearPublished,
          thumbnailUrl: game.thumbnailUrl ?? null,
          pinned: game.pinned,
        })),
      ownedGames: profile.ownedGames.map((game) => ({
        bggId: game.bggId,
        title: game.name,
        year: game.yearPublished,
        thumbnailUrl: game.thumbnailUrl ?? null,
        pinned: false,
      })),
      ownedCollectionVisible: profile.ownedCollectionVisible,
      recentPlays: profile.recentPlays.map((play) => ({
        id: play.id,
        gameId: play.bggId,
        gameTitle: play.gameName,
        playedOn: play.playedOn,
      })),
    },
  };
}

export const loadPublicProfile = cache(
  async (username: string): Promise<PublicProfileProjection | null> => {
    const normalized = username.trim().toLowerCase();
    if (!isServerSupabaseConfigured()) {
      return normalized === INITIAL_PROFILE.username
        ? projectPublicProfile(INITIAL_PROFILE, INITIAL_LIBRARY, INITIAL_PLAYS)
        : null;
    }

    const client = await createClient();
    if (!client) return null;
    const claims = await client.auth.getClaims();
    if (!claims.error && claims.data?.claims?.sub) {
      const assurance = await getFreshAuthenticatorAssurance(client.auth);
      if (requiresMfa(assurance)) return null;
    }
    const { data, error } = await client.rpc("get_public_profile_v5", {
      p_username: normalized,
    });
    if (error) {
      logger.error("profile.public.rpc_failed", {
        username: normalized,
        code: error.code,
      });
      return null;
    }
    if (!data) return null;
    const mapped = mapPublicProfileRpc(data, normalized);
    if (!mapped) return null;
    if (!mapped.avatarPath) return mapped.profile;

    const admin = createAdminClient();
    if (!admin) return mapped.profile;
    const signed = await admin.storage
      .from("avatars")
      .createSignedUrl(mapped.avatarPath, 60 * 60);
    if (signed.error) {
      logger.warn("profile.public.avatar_sign_failed", {
        username: normalized,
        code: signed.error.statusCode,
      });
      return mapped.profile;
    }
    return { ...mapped.profile, avatarUrl: signed.data.signedUrl };
  },
);
