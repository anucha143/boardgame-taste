"use client";

import { useEffect, useState } from "react";

import { ProfileView } from "@/components/profile-view";
import { getMessages, type Locale } from "@/i18n";
import { useClientPageMetadata } from "@/lib/client-page-metadata";
import { edgeApiFetch } from "@/lib/edge-api.client";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";

export function PublicProfileClient({
  locale,
  username,
}: {
  locale: Locale;
  username: string;
}) {
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<{
    key: string;
    profile: PublicProfileProjection | null;
    failed: boolean;
  }>();
  const key = `${username}:${attempt}`;
  const current = result?.key === key ? result : undefined;
  const profile = current?.profile;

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
          setResult({
            key,
            profile: response.ok && payload?.data ? payload.data : null,
            failed: response.status !== 404 && (!response.ok || !payload?.data),
          });
      })
      .catch(() => {
        if (active) setResult({ key, profile: null, failed: true });
      });
    return () => {
      active = false;
    };
  }, [username, key]);

  useClientPageMetadata({
    path: `/${locale}/u/${encodeURIComponent(profile?.username ?? username)}`,
    title: profile
      ? `${profile.displayName} (@${profile.username})`
      : profile === null
        ? getMessages(locale).common.states.empty
        : undefined,
    description: profile?.bio,
    index: profile?.visibility === "public",
  });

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
          {current?.failed
            ? "We could not load this profile"
            : "Profile unavailable"}
        </h1>
        <p className="text-muted mt-3">
          {current?.failed
            ? "Please check your connection and try again."
            : "The link may be incorrect, or this profile may no longer be shared."}
        </p>
        {current?.failed && (
          <button
            type="button"
            onClick={() => setAttempt((value) => value + 1)}
            className="bg-brand mt-5 min-h-11 rounded-xl px-5 font-bold text-white"
          >
            Try again
          </button>
        )}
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
