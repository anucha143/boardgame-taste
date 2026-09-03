import { createHash } from "node:crypto";

import { ImageResponse } from "next/og";
import { createElement } from "react";
import { z } from "zod";

import { logger } from "@/lib/logger";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { assertServerOnly } from "@/modules/catalog/server-only-guard";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";
import { mapPublicProfileRpc } from "@/modules/profiles/public-profile.server";
import { ProfileShareCard } from "@/modules/profiles/share-card";
import type { Database } from "@/types/database.generated";

assertServerOnly("profiles/social-artifact.server");

const BUCKET = "profile-social-cards";
const CARD_VERSION = 1;
const MAX_CARD_BYTES = 5 * 1024 * 1024;

type AdminClient = NonNullable<ReturnType<typeof createAdminClient>>;
type ArtifactJob =
  Database["public"]["Tables"]["profile_social_artifact_jobs"]["Row"];

const ProjectionEnvelopeSchema = z
  .object({
    userId: z.uuid(),
    profile: z.object({ username: z.string().min(3).max(30) }).passthrough(),
  })
  .strict();

function cardProfile(
  profile: PublicProfileProjection,
): PublicProfileProjection {
  return {
    ...profile,
    avatarUrl: undefined,
    games: profile.games.map((game) => ({
      bggId: game.bggId,
      title: game.title,
      year: game.year,
      pinned: game.pinned,
    })),
  };
}

function canonicalProfile(siteUrl: string, username: string) {
  return new URL(`/en/u/${username}`, siteUrl)
    .toString()
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");
}

export function profileSocialProjectionHash(
  profile: PublicProfileProjection,
  siteUrl: string,
) {
  return createHash("sha256")
    .update(
      JSON.stringify({
        version: CARD_VERSION,
        canonicalProfile: canonicalProfile(siteUrl, profile.username),
        profile: cardProfile(profile),
      }),
    )
    .digest("hex");
}

async function loadProjection(admin: AdminClient, userId: string) {
  const result = await admin.rpc("get_profile_social_projection", {
    p_user_id: userId,
  });
  if (result.error) throw new Error(`projection_${result.error.code}`);
  if (!result.data) return null;

  const envelope = ProjectionEnvelopeSchema.safeParse(result.data);
  if (!envelope.success || envelope.data.userId !== userId) {
    throw new Error("projection_invalid");
  }
  const mapped = mapPublicProfileRpc(
    envelope.data.profile,
    envelope.data.profile.username,
  );
  if (!mapped) throw new Error("projection_invalid");
  return cardProfile(mapped.profile);
}

async function removeArtifact(admin: AdminClient, userId: string) {
  const current = await admin
    .from("profile_social_artifacts")
    .select("object_path")
    .eq("user_id", userId)
    .maybeSingle();
  if (current.error) throw new Error(`artifact_lookup_${current.error.code}`);
  if (current.data?.object_path) {
    const removed = await admin.storage
      .from(BUCKET)
      .remove([current.data.object_path]);
    if (removed.error) {
      throw new Error(
        `artifact_remove_${removed.error.statusCode ?? "failed"}`,
      );
    }
  }
  const deleted = await admin
    .from("profile_social_artifacts")
    .delete()
    .eq("user_id", userId);
  if (deleted.error) throw new Error(`artifact_delete_${deleted.error.code}`);
}

async function releaseJob(
  admin: AdminClient,
  job: ArtifactJob,
  workerId: string,
  error: unknown,
) {
  const failed = job.attempts >= 8;
  const delaySeconds = Math.min(3600, 30 * 2 ** Math.max(0, job.attempts - 1));
  const errorCode =
    error instanceof Error
      ? error.message
          .toLowerCase()
          .replace(/[^a-z0-9_]/g, "_")
          .slice(0, 80)
      : "artifact_unknown";
  const result = await admin
    .from("profile_social_artifact_jobs")
    .update({
      status: failed ? "failed" : "retryable",
      next_run_at: new Date(Date.now() + delaySeconds * 1000).toISOString(),
      locked_at: null,
      locked_by: null,
      last_error_code: errorCode,
    })
    .eq("user_id", job.user_id)
    .eq("generation", job.generation)
    .eq("status", "running")
    .eq("locked_by", workerId);
  if (result.error) {
    logger.error("profile.social_artifact.release_failed", {
      userId: job.user_id,
      code: result.error.code,
    });
  }
}

async function renderArtifact(
  admin: AdminClient,
  job: ArtifactJob,
  workerId: string,
  siteUrl: string,
) {
  const profile = await loadProjection(admin, job.user_id);
  if (!profile) {
    await removeArtifact(admin, job.user_id);
    const deleted = await admin
      .from("profile_social_artifact_jobs")
      .delete()
      .eq("user_id", job.user_id)
      .eq("generation", job.generation)
      .eq("status", "running")
      .eq("locked_by", workerId);
    if (deleted.error) throw new Error(`private_settle_${deleted.error.code}`);
    return "removed" as const;
  }

  const projectionHash = profileSocialProjectionHash(profile, siteUrl);
  const objectPath = `${job.user_id}/${projectionHash}.png`;
  const previous = await admin
    .from("profile_social_artifacts")
    .select("object_path")
    .eq("user_id", job.user_id)
    .maybeSingle();
  if (previous.error) throw new Error(`artifact_lookup_${previous.error.code}`);

  const response = new ImageResponse(
    createElement(ProfileShareCard, {
      profile,
      images: { covers: [] },
      canonicalProfile: canonicalProfile(siteUrl, profile.username),
    }),
    { width: 1080, height: 1350 },
  );
  const image = Buffer.from(await response.arrayBuffer());
  if (image.byteLength === 0 || image.byteLength > MAX_CARD_BYTES) {
    throw new Error("artifact_size_invalid");
  }
  const latest = await loadProjection(admin, job.user_id);
  if (
    !latest ||
    profileSocialProjectionHash(latest, siteUrl) !== projectionHash
  )
    return "stale" as const;
  const upload = await admin.storage.from(BUCKET).upload(objectPath, image, {
    cacheControl: "31536000",
    contentType: "image/png",
    upsert: true,
  });
  if (upload.error) {
    throw new Error(`artifact_upload_${upload.error.statusCode ?? "failed"}`);
  }

  const published = await admin
    .rpc("publish_profile_social_artifact", {
      p_generation: job.generation,
      p_object_path: objectPath,
      p_projection_hash: projectionHash,
      p_user_id: job.user_id,
      p_username: profile.username,
      p_worker_id: workerId,
    })
    .then(
      (result) => result,
      () => null,
    );
  if (!published || published.error || !published.data) {
    const current = await admin
      .from("profile_social_artifacts")
      .select("object_path")
      .eq("user_id", job.user_id)
      .maybeSingle();
    if (!current.error && current.data?.object_path !== objectPath) {
      await admin.storage.from(BUCKET).remove([objectPath]);
    }
    if (!published || published.error)
      throw new Error("artifact_publish_failed");
    return "stale" as const;
  }

  if (previous.data?.object_path && previous.data.object_path !== objectPath) {
    const removed = await admin.storage
      .from(BUCKET)
      .remove([previous.data.object_path]);
    if (removed.error) {
      logger.warn("profile.social_artifact.old_object_remove_failed", {
        userId: job.user_id,
        code: removed.error.statusCode,
      });
    }
  }
  return "generated" as const;
}

async function processJobs(
  admin: AdminClient,
  jobs: ArtifactJob[],
  workerId: string,
  siteUrl: string,
) {
  const result = {
    claimed: jobs.length,
    generated: 0,
    removed: 0,
    stale: 0,
    failed: 0,
  };
  for (const job of jobs) {
    try {
      const outcome = await renderArtifact(admin, job, workerId, siteUrl);
      result[outcome] += 1;
    } catch (error) {
      result.failed += 1;
      await releaseJob(admin, job, workerId, error);
      logger.error("profile.social_artifact.generation_failed", {
        userId: job.user_id,
        generation: job.generation,
        code: error instanceof Error ? error.message.slice(0, 100) : "unknown",
      });
    }
  }
  return result;
}

export async function processProfileSocialArtifactQueue({
  admin,
  workerId,
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  limit = 8,
}: {
  admin: AdminClient;
  workerId: string;
  siteUrl?: string;
  limit?: number;
}) {
  const claimed = await admin.rpc("claim_profile_social_artifact_jobs", {
    p_limit: limit,
    p_worker_id: workerId,
  });
  if (claimed.error) throw new Error(`artifact_claim_${claimed.error.code}`);
  return processJobs(admin, claimed.data ?? [], workerId, siteUrl);
}

export async function processProfileSocialArtifactForUser({
  admin,
  userId,
  workerId,
  siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
}: {
  admin: AdminClient;
  userId: string;
  workerId: string;
  siteUrl?: string;
}) {
  const claimed = await admin.rpc("claim_profile_social_artifact_job", {
    p_user_id: userId,
    p_worker_id: workerId,
  });
  if (claimed.error) throw new Error(`artifact_claim_${claimed.error.code}`);
  return processJobs(admin, claimed.data ?? [], workerId, siteUrl);
}

export async function queueProfileSocialArtifact(
  admin: AdminClient,
  userId: string,
  reason: string,
) {
  const queued = await admin.rpc("queue_profile_social_artifact", {
    p_reason: reason,
    p_user_id: userId,
  });
  if (queued.error) throw new Error(`artifact_queue_${queued.error.code}`);
  return queued.data;
}

export async function ensureProfileSocialArtifact(
  admin: AdminClient,
  userId: string,
  reason: string,
) {
  const ensured = await admin.rpc("ensure_profile_social_artifact_job", {
    p_reason: reason,
    p_user_id: userId,
  });
  if (ensured.error) throw new Error(`artifact_ensure_${ensured.error.code}`);
  return ensured.data;
}

export async function downloadProfileSocialArtifact(
  admin: AdminClient,
  username: string,
  siteUrl: string,
) {
  const artifact = await admin
    .from("profile_social_artifacts")
    .select("user_id, object_path, projection_hash")
    .eq("username", username)
    .is("invalidated_at", null)
    .maybeSingle();
  if (artifact.error) throw new Error(`artifact_lookup_${artifact.error.code}`);
  if (!artifact.data) return null;

  // Always validate against the service-only public projection. The normal
  // public-profile RPC is viewer-aware and can include members-only fields for
  // a signed-in owner, which must never change the public social artifact.
  const profile = await loadProjection(admin, artifact.data.user_id);
  if (
    !profile ||
    profile.username.toLowerCase() !== username.toLowerCase() ||
    artifact.data.projection_hash !==
      profileSocialProjectionHash(profile, siteUrl)
  ) {
    return null;
  }
  const downloaded = await admin.storage
    .from(BUCKET)
    .download(artifact.data.object_path);
  if (downloaded.error) {
    throw new Error(
      `artifact_download_${downloaded.error.statusCode ?? "failed"}`,
    );
  }
  return downloaded.data;
}
