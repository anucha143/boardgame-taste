"use client";

import { useEffect, useState } from "react";

import { ProfileView } from "@/components/profile-view";
import { getMessages, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";

export function PublicProfileClient({
  locale,
  username,
}: {
  locale: Locale;
  username: string;
}) {
  const [profile, setProfile] = useState<PublicProfileProjection | null>();

  useEffect(() => {
    let active = true;
    void edgeApiFetch(`/api/profiles/${encodeURIComponent(username)}`, {
      cache: "no-store",
    })
      .then(async (response) => {
        const payload = (await response.json().catch(() => null)) as {
          data?: PublicProfileProjection;
        } | null;
        if (active)
          setProfile(response.ok && payload?.data ? payload.data : null);
      })
      .catch(() => {
        if (active) setProfile(null);
      });
    return () => {
      active = false;
    };
  }, [username]);

  if (profile === undefined) {
    return (
      <div className="mx-auto max-w-6xl px-4 py-14">
        <p className="text-muted font-bold" role="status">
          {getMessages(locale).common.states.loading}
        </p>
      </div>
    );
  }
  if (!profile) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-16 text-center">
        <h1 className="text-3xl font-black">
          {getMessages(locale).common.states.empty}
        </h1>
      </div>
    );
  }
  return (
    <ProfileView
      locale={locale}
      profile={profile}
      preview={profile.visibility === "private"}
    />
  );
}
