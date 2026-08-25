import { after, NextRequest, NextResponse } from "next/server";

import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";
import { loadPublicProfile } from "@/modules/profiles/public-profile.server";
import {
  downloadProfileSocialArtifact,
  ensureProfileSocialArtifact,
  processProfileSocialArtifactForUser,
  queueProfileSocialArtifact,
} from "@/modules/profiles/social-artifact.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 30;

const FIXTURE_SOCIAL_CARD = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=",
  "base64",
);

function errorResponse(code: string, status: number, retryAfter?: string) {
  return NextResponse.json(
    { error: { code, message: "Profile card is unavailable." } },
    {
      status,
      headers: {
        "cache-control": "private, no-store",
        ...(retryAfter ? { "retry-after": retryAfter } : {}),
      },
    },
  );
}

function validUsername(username: string) {
  return /^[a-z0-9_-]{3,30}$/i.test(username);
}

function imageResponse(username: string, image: BodyInit) {
  return new NextResponse(image, {
    headers: {
      "cache-control": "private, no-store, max-age=0",
      "content-disposition": `attachment; filename="${username}-boardgametaste.png"`,
      "content-type": "image/png",
      "x-content-type-options": "nosniff",
    },
  });
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const allowed = await consumeRateLimit(
      request,
      "profile-share-card",
      60,
      10 * 60 * 1_000,
    );
    if (!allowed) return errorResponse("PROFILE_CARD_RATE_LIMITED", 429, "600");
  } catch {
    return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  }

  const { username: rawUsername } = await params;
  if (!validUsername(rawUsername)) {
    return errorResponse("PROFILE_NOT_FOUND", 404);
  }
  const username = rawUsername.toLowerCase();
  if (process.env.APP_DATA_MODE === "fixture") {
    const profile = await loadPublicProfile(username);
    if (!profile) return errorResponse("PROFILE_NOT_FOUND", 404);
    return imageResponse(username, FIXTURE_SOCIAL_CARD);
  }

  const admin = createAdminClient();
  if (!admin) return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  const publicOwner = await admin
    .from("profiles")
    .select("user_id")
    .eq("username", username)
    .eq("account_status", "active")
    .in("profile_visibility", ["public", "unlisted"])
    .maybeSingle();
  if (publicOwner.error) {
    return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  }
  if (!publicOwner.data) return errorResponse("PROFILE_NOT_FOUND", 404);

  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
  try {
    const artifact = await downloadProfileSocialArtifact(
      admin,
      username,
      siteUrl,
    );
    if (!artifact) {
      await ensureProfileSocialArtifact(
        admin,
        publicOwner.data.user_id,
        "delivery_projection_mismatch",
      );
      return errorResponse("PROFILE_CARD_PENDING", 202, "10");
    }
    return imageResponse(username, await artifact.arrayBuffer());
  } catch (error) {
    logger.error("profile.social_artifact.delivery_failed", {
      username,
      code: error instanceof Error ? error.message.slice(0, 100) : "unknown",
    });
    return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  }
}

export async function POST(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  if (!isSameOriginMutation(request)) {
    return errorResponse("PROFILE_CARD_ORIGIN_REJECTED", 403);
  }
  try {
    const allowed = await consumeRateLimit(
      request,
      "profile-share-card-request",
      5,
      10 * 60 * 1_000,
    );
    if (!allowed) return errorResponse("PROFILE_CARD_RATE_LIMITED", 429, "600");
  } catch {
    return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  }

  const { username: rawUsername } = await params;
  if (!validUsername(rawUsername)) {
    return errorResponse("PROFILE_NOT_FOUND", 404);
  }
  const auth = await getAuthenticatedUser();
  if (!auth) return errorResponse("AUTH_REQUIRED", 401);

  const username = rawUsername.toLowerCase();
  const admin = createAdminClient();
  if (!admin) return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  const owner = await admin
    .from("profiles")
    .select("user_id")
    .eq("username", username)
    .eq("account_status", "active")
    .maybeSingle();
  if (owner.error) return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  if (!owner.data || owner.data.user_id !== auth.user.id) {
    return errorResponse("PROFILE_NOT_FOUND", 404);
  }
  const ownerUserId = owner.data.user_id;

  try {
    const generation = await queueProfileSocialArtifact(
      admin,
      ownerUserId,
      "owner_request",
    );
    const workerId = `share-card-${crypto.randomUUID()}`;
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
    after(async () => {
      try {
        await processProfileSocialArtifactForUser({
          admin,
          userId: ownerUserId,
          workerId,
          siteUrl,
        });
      } catch (error) {
        logger.error("profile.social_artifact.owner_generation_failed", {
          userId: ownerUserId,
          code:
            error instanceof Error ? error.message.slice(0, 100) : "unknown",
        });
      }
    });
    return NextResponse.json(
      { queued: true, generation },
      {
        status: 202,
        headers: { "cache-control": "private, no-store", "retry-after": "2" },
      },
    );
  } catch (error) {
    logger.error("profile.social_artifact.owner_queue_failed", {
      userId: ownerUserId,
      code: error instanceof Error ? error.message.slice(0, 100) : "unknown",
    });
    return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  }
}
