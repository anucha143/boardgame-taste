import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";

import { consumeRateLimit } from "@/lib/rate-limit.server";
import { isSameOriginMutation } from "@/lib/request-security";
import {
  issueOAuthConsentTicket,
  OAUTH_PROVIDERS,
} from "@/modules/auth/oauth-consent.server";

const BodySchema = z
  .object({
    provider: z.enum(OAUTH_PROVIDERS),
    agreementsAccepted: z.literal(true),
  })
  .strict();

export async function POST(request: NextRequest) {
  if (!isSameOriginMutation(request)) {
    return NextResponse.json(
      { ok: false, code: "AUTH_ORIGIN_REJECTED" },
      { status: 403, headers: { "cache-control": "private, no-store" } },
    );
  }

  const requestId = request.headers.get("x-request-id") ?? crypto.randomUUID();
  let allowed = false;
  try {
    allowed = await consumeRateLimit(
      request,
      "oauth-consent",
      10,
      15 * 60 * 1_000,
    );
  } catch {
    return NextResponse.json(
      { ok: false, code: "AUTH_UNAVAILABLE", requestId },
      {
        status: 503,
        headers: {
          "cache-control": "private, no-store",
          "x-request-id": requestId,
        },
      },
    );
  }
  if (!allowed) {
    return NextResponse.json(
      { ok: false, code: "AUTH_RATE_LIMITED", requestId },
      {
        status: 429,
        headers: {
          "cache-control": "private, no-store",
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
      {
        status: 400,
        headers: {
          "cache-control": "private, no-store",
          "x-request-id": requestId,
        },
      },
    );
  }

  try {
    return NextResponse.json(
      {
        ok: true,
        ticket: issueOAuthConsentTicket(body.data.provider),
        requestId,
      },
      {
        headers: {
          "cache-control": "private, no-store",
          "x-request-id": requestId,
        },
      },
    );
  } catch {
    return NextResponse.json(
      { ok: false, code: "AUTH_UNAVAILABLE", requestId },
      {
        status: 503,
        headers: {
          "cache-control": "private, no-store",
          "x-request-id": requestId,
        },
      },
    );
  }
}
