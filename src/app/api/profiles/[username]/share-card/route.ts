import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { createElement } from "react";
import sharp from "sharp";

import {
  ProfileShareCard,
  type ShareCardImages,
} from "@/modules/profiles/share-card";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import { loadPublicProfile } from "@/modules/profiles/public-profile.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REMOTE_IMAGE_BYTES = 4 * 1024 * 1024;
const IMAGE_FETCH_TIMEOUT_MS = 5_000;
const ALLOWED_IMAGE_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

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

function isAllowedImageUrl(value: string) {
  try {
    const url = new URL(value);
    if (url.protocol !== "https:") return false;
    const supabaseHost = process.env.NEXT_PUBLIC_SUPABASE_URL
      ? new URL(process.env.NEXT_PUBLIC_SUPABASE_URL).hostname
      : undefined;
    return (
      url.hostname === "cf.geekdo-images.com" ||
      url.hostname === "boardgamegeek.com" ||
      url.hostname === supabaseHost
    );
  } catch {
    return false;
  }
}

async function renderCard(
  profile: Awaited<ReturnType<typeof loadPublicProfile>>,
  images: ShareCardImages,
  canonicalProfile: string,
  filename: string,
) {
  if (!profile) throw new Error("PROFILE_NOT_FOUND");
  const response = new ImageResponse(
    createElement(ProfileShareCard, {
      profile,
      images,
      canonicalProfile,
    }),
    {
      width: 1080,
      height: 1350,
    },
  );
  // Materialize the renderer response here so unsupported or malformed image
  // data can be retried with a text-only card instead of surfacing as a Vercel
  // HTML 500 after this handler has already returned.
  const body = await response.arrayBuffer();
  return new NextResponse(body, {
    headers: {
      "cache-control": "private, no-store, max-age=0",
      "content-disposition": `attachment; filename="${filename}"`,
      "content-type": response.headers.get("content-type") ?? "image/png",
      "x-content-type-options": "nosniff",
    },
  });
}

async function imageDataUrl(value?: string | null) {
  if (!value || !isAllowedImageUrl(value)) return undefined;
  try {
    const response = await fetch(value, {
      cache: "no-store",
      redirect: "error",
      signal: AbortSignal.timeout(IMAGE_FETCH_TIMEOUT_MS),
    });
    if (!response.ok) return undefined;
    const type = response.headers.get("content-type")?.split(";")[0]?.trim();
    if (!type || !ALLOWED_IMAGE_TYPES.has(type)) return undefined;
    const declaredLength = Number(response.headers.get("content-length") ?? 0);
    if (declaredLength > MAX_REMOTE_IMAGE_BYTES || !response.body) {
      return undefined;
    }
    const reader = response.body.getReader();
    const chunks: Buffer[] = [];
    let totalBytes = 0;
    while (true) {
      const { done, value: chunk } = await reader.read();
      if (done) break;
      totalBytes += chunk.byteLength;
      if (totalBytes > MAX_REMOTE_IMAGE_BYTES) {
        await reader.cancel();
        return undefined;
      }
      chunks.push(Buffer.from(chunk));
    }
    const buffer = Buffer.concat(chunks, totalBytes);
    // The private avatar pipeline stores normalized WebP files. Satori's
    // image decoder is not consistent about WebP support across the Node and
    // Vercel runtimes, so normalize that format before handing it to
    // ImageResponse. This keeps a private avatar from turning the whole card
    // render into a 500 response; cover images may still use their original
    // JPEG/PNG representation.
    if (type === "image/webp") {
      const png = await sharp(buffer, {
        animated: false,
        failOn: "warning",
        limitInputPixels: 4096 * 4096,
      })
        .png({ compressionLevel: 9, effort: 3 })
        .toBuffer();
      if (png.byteLength > MAX_REMOTE_IMAGE_BYTES) return undefined;
      return `data:image/png;base64,${png.toString("base64")}`;
    }
    return `data:${type};base64,${buffer.toString("base64")}`;
  } catch {
    return undefined;
  }
}

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  try {
    const allowed = await consumeRateLimit(
      request,
      "profile-share-card",
      20,
      10 * 60 * 1_000,
    );
    if (!allowed) return errorResponse("PROFILE_CARD_RATE_LIMITED", 429, "600");
  } catch {
    return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
  }

  const { username } = await params;
  if (!/^[a-z0-9_-]{3,30}$/i.test(username)) {
    return errorResponse("PROFILE_NOT_FOUND", 404);
  }

  const profile = await loadPublicProfile(username);
  if (!profile) {
    return errorResponse("PROFILE_NOT_FOUND", 404);
  }

  const [avatar, ...covers] = await Promise.all([
    imageDataUrl(profile.avatarUrl),
    ...profile.games.slice(0, 4).map((game) => imageDataUrl(game.thumbnailUrl)),
  ]);
  const images: ShareCardImages = { avatar, covers };
  const filename = `${profile.username}-boardgame-taste.png`;
  const siteUrl = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
  const canonicalProfile = new URL(
    `/en/u/${profile.username}`,
    siteUrl,
  ).toString();
  const displayProfileUrl = canonicalProfile
    .replace(/^https?:\/\//, "")
    .replace(/\/$/, "");

  try {
    return await renderCard(profile, images, displayProfileUrl, filename);
  } catch {
    // A single upstream image must never make the privacy-allowlisted card
    // unavailable. The profile text and initials are still useful and do not
    // require another external fetch.
    try {
      return await renderCard(
        profile,
        { covers: [] },
        displayProfileUrl,
        filename,
      );
    } catch {
      return errorResponse("PROFILE_CARD_UNAVAILABLE", 503, "60");
    }
  }
}
