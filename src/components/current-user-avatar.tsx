"use client";

import { useEffect, useState } from "react";

import { Avatar } from "@/components/avatar";
import { AVATAR_CHANGED_EVENT } from "@/modules/profiles/avatar-events";

export function CurrentUserAvatar({
  authenticated,
  dataMode,
  displayName,
  hydrated,
}: {
  authenticated: boolean;
  dataMode: "fixture" | "supabase";
  displayName: string;
  hydrated: boolean;
}) {
  const [url, setUrl] = useState<string | null>(null);

  useEffect(() => {
    if (!hydrated || !authenticated || dataMode !== "supabase") return;
    let active = true;
    void fetch("/api/me/avatar", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("avatar load failed");
        return (await response.json()) as { avatarUrl: string | null };
      })
      .then((payload) => {
        if (active) setUrl(payload.avatarUrl);
      })
      .catch(() => {
        if (active) setUrl(null);
      });
    return () => {
      active = false;
    };
  }, [authenticated, dataMode, hydrated]);

  useEffect(() => {
    function handleAvatarChanged(event: Event) {
      setUrl((event as CustomEvent<string | null>).detail);
    }
    window.addEventListener(AVATAR_CHANGED_EVENT, handleAvatarChanged);
    return () =>
      window.removeEventListener(AVATAR_CHANGED_EVENT, handleAvatarChanged);
  }, []);

  return (
    <Avatar
      displayName={displayName}
      url={url}
      className="border-line size-11 border text-sm"
    />
  );
}
