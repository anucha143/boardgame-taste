"use client";

import { useEffect } from "react";

import { trackProductEvent } from "@/lib/product-events.client";

export function GameViewTracker({ gameId }: { gameId: number }) {
  useEffect(() => {
    trackProductEvent("game_detail_viewed", { gameId });
  }, [gameId]);
  return null;
}
