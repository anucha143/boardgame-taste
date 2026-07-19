"use client";

/* Signed private-media URLs must be fetched by the browser directly. Sending
 * them through the Next image optimizer would create a second, longer-lived
 * cache outside the avatar access window. */
/* eslint-disable @next/next/no-img-element */

import { useState } from "react";

import { cn } from "@/lib/utils";

export function Avatar({
  displayName,
  url,
  className,
}: {
  displayName: string;
  url?: string | null;
  className?: string;
}) {
  const [failedUrl, setFailedUrl] = useState<string | null>(null);
  const failed = Boolean(url && failedUrl === url);

  return (
    <span
      role="img"
      aria-label={displayName}
      className={cn(
        "grid shrink-0 place-items-center overflow-hidden rounded-full bg-accent-soft font-black text-accent",
        className,
      )}
    >
      {url && !failed ? (
        <img
          src={url}
          alt=""
          className="size-full object-cover"
          onError={() => setFailedUrl(url ?? null)}
        />
      ) : (
        <span aria-hidden="true">
          {displayName.trim().slice(0, 2).toLocaleUpperCase() || "MM"}
        </span>
      )}
    </span>
  );
}
