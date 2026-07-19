import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { isSameOriginMutation } from "@/lib/request-security";
import { createAdminClient } from "@/lib/supabase/admin.server";
import { getAuthenticatedUser } from "@/lib/supabase/auth.server";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const UpdateSchema = z
  .object({
    id: z.uuid(),
    action: z.enum([
      "dismiss",
      "hide_profile",
      "remove_content",
      "suspend_account",
    ]),
    reason: z.string().trim().min(3).max(2_000),
    contentField: z
      .enum(["bio", "avatar", "area", "contact_links"])
      .optional(),
  })
  .strict()
  .superRefine((value, context) => {
    if (value.action === "remove_content" && !value.contentField) {
      context.addIssue({
        code: "custom",
        path: ["contentField"],
        message: "Select the specific profile field to remove.",
      });
    }
    if (value.action !== "remove_content" && value.contentField) {
      context.addIssue({
        code: "custom",
        path: ["contentField"],
        message: "This action does not accept a content field.",
      });
    }
  });

async function moderatorContext() {
  const auth = await getAuthenticatedUser();
  if (!auth) return null;
  const check = await auth.supabase.rpc("is_moderator");
  return !check.error && check.data === true ? auth : null;
}

export async function GET() {
  const auth = await moderatorContext();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "MODERATOR_REQUIRED" } },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const result = await auth.supabase
    .from("profile_reports")
    .select(
      "id,public_reference,reason,details,content_snapshot,status,created_at",
    )
    .eq("status", "open")
    .order("created_at", { ascending: true })
    .limit(100);
  if (result.error) {
    return NextResponse.json(
      { error: { code: "MODERATION_QUEUE_UNAVAILABLE" } },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }
  return NextResponse.json(
    {
      data: (result.data ?? []).map((report) => ({
        id: report.id,
        reference: report.public_reference,
        reason: report.reason,
        details: report.details,
        snapshot: report.content_snapshot,
        status: report.status,
        createdAt: report.created_at,
      })),
    },
    { headers: { "cache-control": "no-store" } },
  );
}

export async function PATCH(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { error: { code: "ORIGIN_REJECTED" } },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const auth = await moderatorContext();
  if (!auth) {
    return NextResponse.json(
      { error: { code: "MODERATOR_REQUIRED" } },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const parsed = UpdateSchema.safeParse(await request.json().catch(() => null));
  if (!parsed.success) {
    return NextResponse.json(
      { error: { code: "MODERATION_INPUT_INVALID" } },
      { status: 400, headers: { "cache-control": "no-store" } },
    );
  }
  const result = await auth.supabase.rpc("moderate_profile_report", {
    p_action: parsed.data.action,
    p_content_field: parsed.data.contentField ?? undefined,
    p_report_id: parsed.data.id,
    p_reason: parsed.data.reason,
  });
  if (result.error) {
    return NextResponse.json(
      { error: { code: "MODERATION_UPDATE_FAILED" } },
      { status: 409, headers: { "cache-control": "no-store" } },
    );
  }
  const moderationResult = result.data as {
    removedAvatarPath?: string;
    [key: string]: unknown;
  } | null;
  if (moderationResult?.removedAvatarPath) {
    const admin = createAdminClient();
    if (admin) {
      await admin.storage
        .from("avatars")
        .remove([moderationResult.removedAvatarPath]);
    }
  }
  return NextResponse.json(
    {
      data: moderationResult
        ? Object.fromEntries(
            Object.entries(moderationResult).filter(
              ([key]) => key !== "removedAvatarPath",
            ),
          )
        : null,
    },
    { headers: { "cache-control": "no-store" } },
  );
}
