import { NextRequest, NextResponse } from "next/server";

import { sanitizeAvatarImage } from "@/lib/image-transform.server";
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
  return `${userId}/avatar.webp`;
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
  const profile = await auth.supabase
    .from("profiles")
    .select("avatar_path")
    .eq("user_id", auth.user.id)
    .single();
  if (profile.error) {
    logger.error("avatar.profile_load_failed", {
      userId: auth.user.id,
      code: profile.error.code,
    });
    return errorResponse(
      "AVATAR_UNAVAILABLE",
      "Profile image is unavailable.",
      503,
    );
  }
  if (!profile.data.avatar_path) {
    return NextResponse.json({ avatarUrl: null }, { headers: responseHeaders });
  }
  try {
    return NextResponse.json(
      { avatarUrl: await signedAvatarUrl(admin, profile.data.avatar_path) },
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

  let sanitized: Uint8Array;
  try {
    sanitized = await sanitizeAvatarImage(
      await file.arrayBuffer(),
      MAX_DIMENSION,
    );
  } catch {
    return errorResponse(
      "AVATAR_INVALID",
      "The image could not be processed safely.",
      400,
    );
  }

  const path = avatarPath(auth.user.id);
  const active = await auth.supabase
    .from("profiles")
    .select("user_id")
    .eq("user_id", auth.user.id)
    .eq("account_status", "active")
    .maybeSingle();
  if (active.error || !active.data)
    return errorResponse(
      "AUTH_REQUIRED",
      "An active account is required.",
      401,
    );
  const upload = await admin.storage
    .from(AVATAR_BUCKET)
    .upload(path, sanitized, {
      cacheControl: "3600",
      contentType: "image/webp",
      upsert: true,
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

  const profile = await auth.supabase
    .from("profiles")
    .update({ avatar_path: path })
    .eq("user_id", auth.user.id)
    .eq("account_status", "active")
    .select("user_id")
    .maybeSingle()
    .then(
      (result) => result,
      () => null,
    );
  if (!profile || profile.error || !profile.data) {
    await admin.storage.from(AVATAR_BUCKET).remove([path]);
    logger.error("avatar.profile_update_failed", {
      userId: auth.user.id,
      code: profile?.error?.code ?? "PROFILE_NOT_ACTIVE",
    });
    return errorResponse(
      "AVATAR_UPLOAD_FAILED",
      "Profile image could not be saved.",
      503,
    );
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
  const profile = await auth.supabase
    .from("profiles")
    .select("avatar_path")
    .eq("user_id", auth.user.id)
    .single();
  if (profile.error) {
    return errorResponse(
      "AVATAR_REMOVE_FAILED",
      "Profile image could not be removed.",
      503,
    );
  }
  const clear = await auth.supabase
    .from("profiles")
    .update({ avatar_path: null })
    .eq("user_id", auth.user.id);
  if (clear.error) {
    logger.error("avatar.profile_clear_failed", {
      userId: auth.user.id,
      code: clear.error.code,
    });
    return errorResponse(
      "AVATAR_REMOVE_FAILED",
      "Profile image could not be removed.",
      503,
    );
  }
  if (profile.data.avatar_path) {
    const remove = await admin.storage
      .from(AVATAR_BUCKET)
      .remove([profile.data.avatar_path]);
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
