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
  locale: z.literal("en"),
  next: z.string().max(2_000).optional(),
  provider: z.enum(["google", "facebook", "x"]),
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

function safeNext(locale: string, value: string | undefined) {
  return value?.startsWith(`/${locale}/`) && !value.startsWith("//")
    ? value
    : undefined;
}

async function isProviderAvailable(url: string) {
  try {
    const probeUrl = new URL(url);
    probeUrl.searchParams.set("skip_http_redirect", "true");
    const response = await fetch(probeUrl, {
      cache: "no-store",
      redirect: "manual",
      signal: AbortSignal.timeout(3_000),
    });
    return response.status >= 200 && response.status < 400;
  } catch {
    return false;
  }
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
      "oauth-auth",
      20,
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
  const next = safeNext(body.data.locale, body.data.next);
  const callbackUrl = new URL(`/${body.data.locale}/auth/callback`, origin);
  callbackUrl.searchParams.set("intent", body.data.intent);
  if (next) callbackUrl.searchParams.set("next", next);

  const result = await routeClient.client.auth.signInWithOAuth({
    provider: body.data.provider,
    options: {
      redirectTo: callbackUrl.toString(),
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
  if (result.error || !result.data.url) {
    return routeClient.applyTo(
      NextResponse.json(
        { ok: false, code: "OAUTH_UNAVAILABLE", requestId },
        {
          status: 503,
          headers: { "cache-control": "no-store", "x-request-id": requestId },
        },
      ),
    );
  }

  // Supabase's SDK builds the authorize URL locally, so a disabled provider
  // is otherwise discovered only after the browser leaves our app and shows
  // Supabase's raw 400 JSON. Probe the provider endpoint first so the user
  // receives the same safe in-app recovery message as other OAuth failures.
  if (!(await isProviderAvailable(result.data.url))) {
    return routeClient.applyTo(
      NextResponse.json(
        { ok: false, code: "OAUTH_UNAVAILABLE", requestId },
        {
          status: 503,
          headers: { "cache-control": "no-store", "x-request-id": requestId },
        },
      ),
    );
  }

  return routeClient.applyTo(
    NextResponse.json(
      { ok: true, mode: "redirect", url: result.data.url, requestId },
      { headers: { "cache-control": "no-store", "x-request-id": requestId } },
    ),
  );
}
