import { NextResponse } from "next/server";

import { getAuthenticatedUser } from "@/lib/supabase/auth.server";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { loadAccountState } from "@/modules/account/repository.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  const auth = await getAuthenticatedUser();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "AUTH_REQUIRED", message: "Sign in is required." } },
      { status: 401, headers: { "cache-control": "no-store" } },
    );
  }
  const admin = createAdminClient();
  if (!admin) {
    return NextResponse.json(
      {
        error: {
          code: "EXPORT_UNAVAILABLE",
          message: "The export service is unavailable.",
        },
      },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }

  try {
    const [data, consent, profile] = await Promise.all([
      loadAccountState(admin, auth.user.id),
      admin
        .from("account_consents")
        .select(
          "terms_version,privacy_version,age_over_18_confirmed_at,terms_accepted_at,privacy_acknowledged_at,created_at",
        )
        .eq("user_id", auth.user.id)
        .single(),
      admin
        .from("profiles")
        .select("avatar_path,created_at")
        .eq("user_id", auth.user.id)
        .single(),
    ]);
    if (consent.error) throw consent.error;
    if (profile.error) throw profile.error;

    let avatar: {
      fileName: string;
      contentType: string;
      base64: string;
    } | null = null;
    if (profile.data.avatar_path) {
      const download = await admin.storage
        .from("avatars")
        .download(profile.data.avatar_path);
      if (download.error) throw download.error;
      avatar = {
        fileName: "profile-image.webp",
        contentType: download.data.type || "image/webp",
        base64: Buffer.from(await download.data.arrayBuffer()).toString(
          "base64",
        ),
      };
    }

    const exportDocument = {
      exportedAt: new Date().toISOString(),
      account: {
        id: auth.user.id,
        email: auth.user.email ?? null,
        createdAt: auth.user.created_at,
        profileCreatedAt: profile.data.created_at,
      },
      consent: {
        termsVersion: consent.data.terms_version,
        privacyVersion: consent.data.privacy_version,
        ageOver18ConfirmedAt: consent.data.age_over_18_confirmed_at,
        termsAcceptedAt: consent.data.terms_accepted_at,
        privacyAcknowledgedAt: consent.data.privacy_acknowledged_at,
        recordedAt: consent.data.created_at,
      },
      avatar,
      ...data,
    };
    return new NextResponse(JSON.stringify(exportDocument, null, 2), {
      headers: {
        "cache-control": "no-store, max-age=0",
        "content-disposition":
          'attachment; filename="boardgame-taste-data-export.json"',
        "content-type": "application/json; charset=utf-8",
        "x-content-type-options": "nosniff",
      },
    });
  } catch {
    return NextResponse.json(
      {
        error: {
          code: "EXPORT_FAILED",
          message: "The export could not be created.",
        },
      },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
}
