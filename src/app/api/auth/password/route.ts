import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { isSameOriginMutation } from "@/lib/request-security";
import { consumeRateLimit } from "@/lib/rate-limit.server";
import {
  createRouteClient,
  isServerSupabaseConfigured,
} from "@/lib/supabase/server";
import { PRIVACY_VERSION, TERMS_VERSION } from "@/modules/auth/consent";
import { PasswordSchema, SignInPasswordSchema } from "@/modules/auth/password";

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
      password: SignInPasswordSchema,
    })
    .strict(),
  z
    .object({
      ...CommonFields,
      intent: z.literal("sign-up"),
      password: PasswordSchema,
      passwordConfirmation: z.string(),
      agreementsAccepted: z.literal(true),
    })
    .refine((value) => value.password === value.passwordConfirmation, {
      path: ["passwordConfirmation"],
      message: "Passwords do not match.",
    })
    .strict(),
]);

function safeNext(locale: string, value: string | undefined) {
  return value?.startsWith(`/${locale}/`) && !value.startsWith("//")
    ? value
    : undefined;
}

function callbackUrl(
  origin: string,
  locale: "en",
  intent: "sign-in" | "sign-up",
  next: string | undefined,
  includePasswordSession = true,
) {
  const callback = new URL(`/${locale}/auth/callback`, origin);
  callback.searchParams.set("intent", intent);
  if (includePasswordSession) callback.searchParams.set("password", "1");
  if (next) callback.searchParams.set("next", next);
  return callback.toString();
}

function json(
  body: Record<string, unknown>,
  init: ResponseInit | undefined,
  routeClient: ReturnType<typeof createRouteClient>,
) {
  const response = NextResponse.json(body, {
    ...init,
    headers: {
      "cache-control": "no-store",
      ...(init?.headers ?? {}),
    },
  });
  return routeClient?.applyTo(response) ?? response;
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
      "password-auth",
      10,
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
  const redirectTo = callbackUrl(
    origin,
    body.data.locale,
    body.data.intent,
    next,
  );
  const emailRedirectTo = callbackUrl(
    origin,
    body.data.locale,
    body.data.intent,
    next,
    false,
  );

  if (body.data.intent === "sign-in") {
    const result = await routeClient.client.auth.signInWithPassword({
      email: body.data.email,
      password: body.data.password,
    });
    if (result.error || !result.data.session) {
      return json(
        { ok: false, code: "AUTH_INVALID_CREDENTIALS", requestId },
        { status: 401, headers: { "x-request-id": requestId } },
        routeClient,
      );
    }
    return json(
      { ok: true, mode: "authenticated", redirectTo, requestId },
      { headers: { "x-request-id": requestId } },
      routeClient,
    );
  }

  const result = await routeClient.client.auth.signUp({
    email: body.data.email,
    password: body.data.password,
    options: {
      emailRedirectTo,
      data: {
        terms_version: TERMS_VERSION,
        privacy_version: PRIVACY_VERSION,
        consented_at: new Date().toISOString(),
      },
    },
  });
  if (result.error || !result.data.user) {
    // Keep provider/account state out of the public response. In particular,
    // an existing email must not be distinguishable from another signup
    // failure by an unauthenticated caller. Do not claim that a confirmation
    // email was sent when Supabase rejected the signup or returned no user.
    return json(
      { ok: false, code: "AUTH_SIGNUP_FAILED", requestId },
      { status: 400, headers: { "x-request-id": requestId } },
      routeClient,
    );
  }

  if (result.data.session) {
    return json(
      { ok: true, mode: "authenticated", redirectTo, requestId },
      { status: 201, headers: { "x-request-id": requestId } },
      routeClient,
    );
  }

  return json(
    {
      ok: true,
      mode: "email-confirmation-required",
      redirectTo,
      requestId,
    },
    { headers: { "x-request-id": requestId } },
    routeClient,
  );
}
