import { ImageResponse } from "next/og";
import { NextRequest, NextResponse } from "next/server";
import { createElement } from "react";

import {
  ProfileShareCard,
  type ShareCardImages,
} from "@/modules/profiles/share-card";
import { loadPublicProfile } from "@/modules/profiles/public-profile.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_REMOTE_IMAGE_BYTES = 4 * 1024 * 1024;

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

async function imageDataUrl(value?: string | null) {
  if (!value || !isAllowedImageUrl(value)) return undefined;
  try {
    const response = await fetch(value, { cache: "no-store" });
    if (!response.ok) return undefined;
    const type = response.headers.get("content-type");
    if (!type?.startsWith("image/")) return undefined;
    const buffer = Buffer.from(await response.arrayBuffer());
    if (buffer.byteLength > MAX_REMOTE_IMAGE_BYTES) return undefined;
    return `data:${type};base64,${buffer.toString("base64")}`;
  } catch {
    return undefined;
  }
}

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ username: string }> },
) {
  const { username } = await params;
  if (!/^[a-z0-9_-]{3,30}$/i.test(username)) {
    return NextResponse.json(
      { error: { code: "PROFILE_NOT_FOUND", message: "Profile not found." } },
      { status: 404, headers: { "cache-control": "private, no-store" } },
    );
  }

  const profile = await loadPublicProfile(username);
  if (!profile) {
    return NextResponse.json(
      { error: { code: "PROFILE_NOT_FOUND", message: "Profile not found." } },
      { status: 404, headers: { "cache-control": "private, no-store" } },
    );
  }

  const [avatar, ...covers] = await Promise.all([
    imageDataUrl(profile.avatarUrl),
    ...profile.games
      .slice(0, 4)
      .map((game) => imageDataUrl(game.thumbnailUrl)),
  ]);
  const images: ShareCardImages = { avatar, covers };
  const filename = `${profile.username}-boardgame-taste.png`;

  return new ImageResponse(
    createElement(ProfileShareCard, { profile, images }),
    {
      width: 1080,
      height: 1350,
      headers: {
        "cache-control": "private, no-store, max-age=0",
        "content-disposition": `attachment; filename="${filename}"`,
        "x-content-type-options": "nosniff",
      },
    },
  );
}
