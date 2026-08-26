"use client";

import { edgeApiFetch } from "@/lib/edge-api.client";

export type ProductEventName =
  | "onboarding_completed"
  | "search_completed"
  | "game_detail_viewed"
  | "library_status_changed"
  | "play_logged"
  | "recommendation_impression"
  | "recommendation_feedback"
  | "profile_shared";

export function trackProductEvent(
  eventName: ProductEventName,
  properties: Record<string, string | number | boolean | null> = {},
) {
  void edgeApiFetch("/api/events", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ eventName, properties }),
    keepalive: true,
  }).catch(() => undefined);
}
