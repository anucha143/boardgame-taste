import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { isSameOriginMutation } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import {
  createRouteClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";

const BodySchema = z
  .object({
    email: z.email().max(254),
    locale: z.literal("en"),
    next: z.string().max(2_000).optional(),
  })
  .strict();

function safeNext(locale: string, value: string | undefined) {
  return value?.startsWith(`/${locale}/`) && !value.startsWith("//")
    ? value
    : undefined;
}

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
    allowed = await consumeRateLimit(
      request,
      "password-confirmation-resend",
      3,
      15 * 60 * 1_000,
    );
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
        headers: {
          "cache-control": "no-store",
          "retry-after": "900",
          "x-request-id": requestId,
        },
      },
    );
  }

  const body = BodySchema.safeParse(await request.json().catch(() => null));
  if (!body.success) {
    return NextResponse.json(
      { ok: false, code: "AUTH_INPUT_INVALID", requestId },
      { status: 400, headers: { "cache-control": "no-store" } },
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
      { ok: false, code: "AUTH_UNAVAILABLE", requestId },
      { status: 503, headers: { "cache-control": "no-store" } },
    );
  }

  const origin = process.env.NEXT_PUBLIC_SITE_URL ?? request.nextUrl.origin;
  const callbackUrl = new URL("/en/auth/callback", origin);
  callbackUrl.searchParams.set("intent", "sign-up");
  const next = safeNext(body.data.locale, body.data.next);
  if (next) callbackUrl.searchParams.set("next", next);

  const result = await routeClient.client.auth.resend({
    type: "signup",
    email: body.data.email,
    options: { emailRedirectTo: callbackUrl.toString() },
  });
  if (result.error) {
    return routeClient.applyTo(
      NextResponse.json(
        { ok: false, code: "AUTH_CONFIRMATION_RESEND_FAILED", requestId },
        {
          status: 503,
          headers: {
            "cache-control": "no-store",
            "x-request-id": requestId,
          },
        },
      ),
    );
  }

  return routeClient.applyTo(
    NextResponse.json(
      { ok: true, mode: "accepted", requestId },
      { headers: { "cache-control": "no-store", "x-request-id": requestId } },
    ),
  );
}
