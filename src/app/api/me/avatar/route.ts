import { NextRequest, NextResponse } from "next/server";
import { randomUUID } from "node:crypto";
import sharp from "sharp";

import { createBinaryBlob } from "@/lib/binary-upload.server";
import { logger } from "@/lib/logger";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const AVATAR_BUCKET = "avatars";
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const MAX_MULTIPART_BYTES = MAX_UPLOAD_BYTES + 128 * 1024;
const MAX_DIMENSION = 4096;
const SIGNED_URL_TTL_SECONDS = 60 * 60;
const responseHeaders = {
  "cache-control": "no-store, max-age=0",
  vary: "cookie",
};

function avatarPath(userId: string) {
  return `${userId}/avatar-${randomUUID()}.webp`;
}

function errorResponse(code: string, message: string, status: number) {
  return NextResponse.json(
    { error: { code, message } },
    { status, headers: responseHeaders },
  );
}

async function signedAvatarUrl(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  path: string,
) {
  const signed = await admin.storage
    .from(AVATAR_BUCKET)
    .createSignedUrl(path, SIGNED_URL_TTL_SECONDS);
  if (signed.error) throw signed.error;
  return signed.data.signedUrl;
}

async function loadActiveProfile(
  admin: NonNullable<ReturnType<typeof createAdminClient>>,
  userId: string,
) {
  const profile = await admin
    .from("profiles")
    .select("avatar_path, account_status")
    .eq("user_id", userId)
    .maybeSingle();
  if (profile.error) {
    return {
      response: errorResponse(
        "AVATAR_UNAVAILABLE",
        "Profile image is unavailable.",
        503,
      ),
      profile: null,
      code: profile.error.code,
    };
  }
  if (!profile.data) {
    return {
      response: errorResponse(
        "PROFILE_NOT_READY",
        "Your profile is still being prepared. Refresh and try again.",
        409,
      ),
      profile: null,
      code: "PROFILE_NOT_READY",
    };
  }
  if (profile.data.account_status === "deleting") {
    return {
      response: errorResponse(
        "ACCOUNT_DELETION_PENDING",
        "Finish deleting this account before creating it again.",
        409,
      ),
      profile: null,
      code: "ACCOUNT_DELETION_PENDING",
    };
  }
  if (profile.data.account_status !== "active") {
    return {
      response: errorResponse(
        "ACCOUNT_UNAVAILABLE",
        "This account is unavailable.",
        403,
      ),
      profile: null,
      code: "ACCOUNT_UNAVAILABLE",
    };
  }
  return { response: null, profile: profile.data, code: null };
}

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return errorResponse("AUTH_REQUIRED", "Sign in is required.", 401);
  }
  const admin = createAdminClient();
  if (!admin) {
    return errorResponse(
      "AVATAR_UNAVAILABLE",
      "Profile image is unavailable.",
      503,
    );
  }
  const lifecycle = await loadActiveProfile(admin, auth.user.id);
  if (lifecycle.response || !lifecycle.profile) {
    logger.error("avatar.profile_load_failed", {
      userId: auth.user.id,
      code: lifecycle.code ?? "PROFILE_NOT_READY",
    });
    return lifecycle.response!;
  }
  if (!lifecycle.profile.avatar_path) {
    return NextResponse.json({ avatarUrl: null }, { headers: responseHeaders });
  }
  try {
    return NextResponse.json(
      {
        avatarUrl: await signedAvatarUrl(admin, lifecycle.profile.avatar_path),
      },
      { headers: responseHeaders },
    );
  } catch (error) {
    logger.error("avatar.sign_failed", {
      userId: auth.user.id,
      code:
        typeof error === "object" && error && "statusCode" in error
          ? String(error.statusCode)
          : "UNKNOWN",
    });
    return errorResponse(
      "AVATAR_UNAVAILABLE",
      "Profile image is unavailable.",
      503,
    );
  }
}

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return errorResponse(
      "ORIGIN_REJECTED",
      "Request origin was rejected.",
      403,
    );
  }
  const contentLength = Number(request.headers.get("content-length") ?? 0);
  if (contentLength > MAX_MULTIPART_BYTES) {
    return errorResponse(
      "AVATAR_TOO_LARGE",
      "Choose an image smaller than 2 MB.",
      413,
    );
  }
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return errorResponse("AUTH_REQUIRED", "Sign in is required.", 401);
  }
  const admin = createAdminClient();
  if (!admin) {
    return errorResponse(
      "AVATAR_UNAVAILABLE",
      "Profile image upload is unavailable.",
      503,
    );
  }

  try {
    const allowed = await consumeRateLimit(
      request,
      "avatar-upload",
      20,
      60 * 60 * 1_000,
    );
    if (!allowed) {
      return NextResponse.json(
        { error: { code: "AVATAR_RATE_LIMITED", message: "Try again later." } },
        {
          status: 429,
          headers: { ...responseHeaders, "retry-after": "3600" },
        },
      );
    }
  } catch (error) {
    logger.error("avatar.rate_limit_failed", {
      userId: auth.user.id,
      error: error instanceof Error ? error.message : "unknown",
    });
    return errorResponse(
      "AVATAR_UNAVAILABLE",
      "Profile image upload is unavailable.",
      503,
    );
  }

  let file: File | null = null;
  try {
    const form = await request.formData();
    const candidate = form.get("avatar");
    file = candidate instanceof File ? candidate : null;
  } catch {
    return errorResponse("AVATAR_INVALID", "Choose a valid image file.", 400);
  }
  if (!file || file.size === 0) {
    return errorResponse("AVATAR_REQUIRED", "Choose an image file.", 400);
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    return errorResponse(
      "AVATAR_TOO_LARGE",
      "Choose an image smaller than 2 MB.",
      413,
    );
  }

  let sanitized: Buffer;
  try {
    const input = Buffer.from(await file.arrayBuffer());
    const image = sharp(input, {
      animated: false,
      failOn: "warning",
      limitInputPixels: MAX_DIMENSION * MAX_DIMENSION,
    });
    const metadata = await image.metadata();
    if (
      !metadata.format ||
      !["jpeg", "png", "webp"].includes(metadata.format) ||
      !metadata.width ||
      !metadata.height ||
      metadata.width > MAX_DIMENSION ||
      metadata.height > MAX_DIMENSION ||
      (metadata.pages ?? 1) !== 1
    ) {
      return errorResponse(
        "AVATAR_INVALID",
        "Use a JPEG, PNG, or WebP image up to 4096 × 4096 pixels.",
        400,
      );
    }
    sanitized = await image
      .rotate()
      .resize(512, 512, { fit: "cover", position: "attention" })
      .webp({ quality: 82, effort: 4 })
      .toBuffer();
  } catch {
    return errorResponse(
      "AVATAR_INVALID",
      "The image could not be processed safely.",
      400,
    );
  }

  const currentProfile = await loadActiveProfile(admin, auth.user.id);
  if (currentProfile.response || !currentProfile.profile) {
    logger.error("avatar.profile_load_before_upload_failed", {
      userId: auth.user.id,
      code: currentProfile.code ?? "PROFILE_NOT_READY",
    });
    return currentProfile.response!;
  }

  const path = avatarPath(auth.user.id);
  const storageBody = createBinaryBlob(sanitized, "image/webp");
  const upload = await admin.storage
    .from(AVATAR_BUCKET)
    .upload(path, storageBody, {
      cacheControl: "31536000",
      contentType: "image/webp",
      upsert: false,
    });
  if (upload.error) {
    logger.error("avatar.upload_failed", {
      userId: auth.user.id,
      code: upload.error.statusCode,
    });
    return errorResponse(
      "AVATAR_UPLOAD_FAILED",
      "Profile image could not be saved.",
      503,
    );
  }

  const persisted = await admin.storage.from(AVATAR_BUCKET).download(path);
  let persistedBytes: Buffer | null = null;
  if (!persisted.error) {
    persistedBytes = Buffer.from(await persisted.data.arrayBuffer());
  }
  if (!persistedBytes?.equals(sanitized)) {
    await admin.storage.from(AVATAR_BUCKET).remove([path]);
    logger.error("avatar.upload_integrity_failed", {
      userId: auth.user.id,
      code: persisted.error?.statusCode ?? "BYTE_MISMATCH",
    });
    return errorResponse(
      "AVATAR_UPLOAD_FAILED",
      "Profile image could not be saved safely.",
      503,
    );
  }

  const profile = await admin
    .from("profiles")
    .update({ avatar_path: path })
    .eq("user_id", auth.user.id)
    .eq("account_status", "active")
    .select("avatar_path")
    .maybeSingle();
  if (profile.error || !profile.data) {
    await admin.storage.from(AVATAR_BUCKET).remove([path]);
    logger.error("avatar.profile_update_failed", {
      userId: auth.user.id,
      code: profile.error?.code ?? "ACCOUNT_NOT_ACTIVE",
    });
    return errorResponse(
      "AVATAR_UPLOAD_FAILED",
      "Profile image could not be saved.",
      503,
    );
  }

  if (currentProfile.profile.avatar_path) {
    const remove = await admin.storage
      .from(AVATAR_BUCKET)
      .remove([currentProfile.profile.avatar_path]);
    if (remove.error) {
      logger.warn("avatar.previous_object_cleanup_failed", {
        userId: auth.user.id,
        code: remove.error.statusCode,
      });
    }
  }

  try {
    const avatarUrl = await signedAvatarUrl(admin, path);
    return NextResponse.json(
      { avatarUrl },
      { status: 201, headers: responseHeaders },
    );
  } catch (error) {
    logger.warn("avatar.sign_after_upload_failed", {
      userId: auth.user.id,
      code:
        typeof error === "object" && error && "statusCode" in error
          ? String(error.statusCode)
          : "UNKNOWN",
    });
    return NextResponse.json(
      { avatarUrl: null },
      { status: 201, headers: responseHeaders },
    );
  }
}

export async function DELETE(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return errorResponse(
      "ORIGIN_REJECTED",
      "Request origin was rejected.",
      403,
    );
  }
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return errorResponse("AUTH_REQUIRED", "Sign in is required.", 401);
  }
  const admin = createAdminClient();
  if (!admin) {
    return errorResponse(
      "AVATAR_REMOVE_FAILED",
      "Profile image could not be removed.",
      503,
    );
  }
  const profile = await loadActiveProfile(admin, auth.user.id);
  if (profile.response || !profile.profile) return profile.response!;
  const clear = await admin
    .from("profiles")
    .update({ avatar_path: null })
    .eq("user_id", auth.user.id)
    .eq("account_status", "active")
    .select("avatar_path")
    .maybeSingle();
  if (clear.error || !clear.data) {
    logger.error("avatar.profile_clear_failed", {
      userId: auth.user.id,
      code: clear.error?.code ?? "ACCOUNT_NOT_ACTIVE",
    });
    return errorResponse(
      "AVATAR_REMOVE_FAILED",
      "Profile image could not be removed.",
      503,
    );
  }
  if (profile.profile.avatar_path) {
    const remove = await admin.storage
      .from(AVATAR_BUCKET)
      .remove([profile.profile.avatar_path]);
    if (remove.error) {
      // The database reference is already gone, so the image is no longer
      // exposed. Maintenance can safely clean up the orphan later.
      logger.warn("avatar.object_cleanup_failed", {
        userId: auth.user.id,
        code: remove.error.statusCode,
      });
    }
  }
  return NextResponse.json({ ok: true }, { headers: responseHeaders });
}
