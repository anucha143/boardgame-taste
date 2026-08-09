"use client";

import { LoaderCircle } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";

const RETRY_DELAYS_MS = [1_500, 2_500, 4_000, 6_000, 9_000] as const;

export function CatalogHydrationRefresh({
  bggId,
  pendingMessage,
  delayedMessage,
}: {
  bggId: number;
  pendingMessage: string;
  delayedMessage: string;
}) {
  const router = useRouter();
  const [delayed, setDelayed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    let timer: ReturnType<typeof setTimeout> | undefined;

    async function poll(attempt: number) {
      if (cancelled) return;
      try {
        const response = await fetch(`/api/catalog/games/${bggId}`, {
          cache: "no-store",
        });
        if (response.ok) {
          router.refresh();
          return;
        }
        if (response.status !== 202 && response.status !== 503) {
          setDelayed(true);
          return;
        }
      } catch {
        // A later bounded poll may still succeed after a transient network error.
      }

      const delay = RETRY_DELAYS_MS[attempt + 1];
      if (delay === undefined) {
        setDelayed(true);
        return;
      }
      timer = setTimeout(() => void poll(attempt + 1), delay);
    }

    timer = setTimeout(() => void poll(0), RETRY_DELAYS_MS[0]);
    return () => {
      cancelled = true;
      if (timer) clearTimeout(timer);
    };
  }, [bggId, router]);

  return (
    <p
      className="bg-brand-soft text-brand-ink mt-5 flex min-h-12 items-center gap-3 rounded-2xl px-4 py-3 text-sm font-bold"
      role="status"
      aria-live="polite"
    >
      <LoaderCircle
        aria-hidden="true"
        className="size-5 shrink-0 motion-safe:animate-spin"
      />
      {delayed ? delayedMessage : pendingMessage}
    </p>
  );
}
