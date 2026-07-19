import { createHmac } from "node:crypto";
import type { NextRequest } from "next/server";

import { createAdminClient } from "@/lib/supabase/admin.server";
import { assertServerOnly } from "@/modules/catalog/server-only-guard";

assertServerOnly("rate-limit.server");

const globalFallback = globalThis as typeof globalThis & {
  __meepleMateFallbackRateLimits?: Map<string, number[]>;
};
const fallbackLimits =
  globalFallback.__meepleMateFallbackRateLimits ?? new Map<string, number[]>();
globalFallback.__meepleMateFallbackRateLimits = fallbackLimits;

function clientKey(request: NextRequest) {
  const forwarded = request.headers.get("x-forwarded-for")?.split(",")[0]?.trim();
  return forwarded ?? request.headers.get("x-real-ip") ?? "local-development";
}

function hashClientKey(request: NextRequest) {
  const secret =
    process.env.RATE_LIMIT_SECRET ??
    process.env.SUPABASE_SERVICE_ROLE_KEY ??
    "meeplemate-local-fixture";
  return createHmac("sha256", secret).update(clientKey(request)).digest("hex");
}

export async function consumeRateLimit(
  request: NextRequest,
  bucket: string,
  limit: number,
  windowMs: number,
) {
  const keyHash = hashClientKey(request);
  const now = Date.now();
  const windowStartMs = Math.floor(now / windowMs) * windowMs;
  const admin =
    process.env.APP_DATA_MODE === "supabase" ? createAdminClient() : null;
  if (admin) {
    const { data, error } = await admin.rpc("consume_api_rate_limit", {
      p_bucket: bucket,
      p_key_hash: keyHash,
      p_window_start: new Date(windowStartMs).toISOString(),
      p_expires_at: new Date(windowStartMs + windowMs * 2).toISOString(),
      p_limit: limit,
    });
    if (error) throw new Error(`rate limit unavailable: ${error.message}`);
    return Boolean(data);
  }

  const fallbackKey = `${bucket}:${keyHash}`;
  const recent = (fallbackLimits.get(fallbackKey) ?? []).filter(
    (timestamp) => now - timestamp < windowMs,
  );
  if (recent.length >= limit) return false;
  recent.push(now);
  fallbackLimits.set(fallbackKey, recent);
  return true;
}
