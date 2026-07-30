import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import {
  createRouteClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/modules/auth/consent";

const CommonFields = {
  email: z.email().max(254),
  locale: z.literal("en"),
  next: z.string().max(2_000).optional(),
};

const BodySchema = z.discriminatedUnion("intent", [
  z
    .object({
      ...CommonFields,
      intent: z.literal("sign-in"),
    })
    .strict(),
  z
    .object({
      ...CommonFields,
      intent: z.literal("sign-up"),
      agreementsAccepted: z.literal(true),
    })
    .strict(),
]);

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { ok: false, code: "AUTH_ORIGIN_REJECTED" },
      { status: 403, headers: { "cache-control": "no-store" } },
    );
  }
  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  let allowed = false;
  try {
    allowed = await consumeRateLimit(request, "magic-link", 5, 15 * 60 * 1_000);
  } catch {
    return NextResponse.json(
      { ok: false, code: "AUTH_UNAVAILABLE", requestId },
      {
        status: 503,
        headers: { "cache-control": "no-store", "x-request-id": requestId },
      },
    );
  }
  if (!allowed) {
    return NextResponse.json(
      { ok: false, code: "AUTH_RATE_LIMITED", requestId },
      {
        status: 429,
        headers: { "retry-after": "900", "x-request-id": requestId },
      },
    );
  }

  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { ok: false, code: "AUTH_INPUT_INVALID", requestId },
      { status: 400, headers: { "x-request-id": requestId } },
    );
  }

  if (!isServerSupabaseConfigured()) {
    return NextResponse.json(
      { ok: true, mode: "fixture", requestId },
      { headers: { "cache-control": "no-store", "x-request-id": requestId } },
    );
  }

  const routeClient = createRouteClient(request);
  if (!routeClient) {
    return NextResponse.json(
      { ok: true, mode: "accepted", requestId },
      { headers: { "cache-control": "no-store", "x-request-id": requestId } },
    );
  }
  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
  const safeNext =
    body.data.next?.startsWith(`/${body.data.locale}/`) &&
    !body.data.next.startsWith("//")
      ? body.data.next
      : undefined;
  const callbackUrl = new URL(`/${body.data.locale}/auth/callback`, origin);
  callbackUrl.searchParams.set("intent", body.data.intent);
  if (safeNext) callbackUrl.searchParams.set("next", safeNext);
  const { error } = await routeClient.client.auth.signInWithOtp({
    email: body.data.email,
    options: {
      emailRedirectTo: callbackUrl.toString(),
      shouldCreateUser: body.data.intent === "sign-up",
      ...(body.data.intent === "sign-up"
        ? {
            data: {
              terms_version: TERMS_VERSION,
              privacy_version: PRIVACY_VERSION,
              consented_at: new Date().toISOString(),
            },
          }
        : {}),
    },
  });

  if (error?.status === 429) {
    return routeClient.applyTo(
      NextResponse.json(
        { ok: false, code: "AUTH_RATE_LIMITED", requestId },
        {
          status: 429,
          headers: {
            "cache-control": "no-store",
            "retry-after": "60",
            "x-request-id": requestId,
          },
        },
      ),
    );
  }
  if (error && (error.status ?? 0) >= 500) {
    return routeClient.applyTo(
      NextResponse.json(
        { ok: false, code: "AUTH_UNAVAILABLE", requestId },
        {
          status: 503,
          headers: {
            "cache-control": "no-store",
            "retry-after": "60",
            "x-request-id": requestId,
          },
        },
      ),
    );
  }

  // Always return the same public result to avoid account enumeration.
  return routeClient.applyTo(
    NextResponse.json(
      { ok: true, mode: error ? "accepted" : "live", requestId },
      { headers: { "cache-control": "no-store", "x-request-id": requestId } },
    ),
  );
}
