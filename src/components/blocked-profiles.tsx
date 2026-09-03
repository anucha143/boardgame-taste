"use client";

import { getSettingsMessages } from "@/i18n/messages/settings";

import { UserRoundX } from "lucide-react";
import { useEffect, useState } from "react";

import { getMessages, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";

interface BlockedProfile {
  username: string;
  displayName: string;
}

export function BlockedProfiles({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const settingsMessages = getSettingsMessages(locale);
  const [profiles, setProfiles] = useState<BlockedProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void edgeApiFetch("/api/me/blocks", {
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("blocks unavailable");
        return (await response.json()) as { data: BlockedProfile[] };
      })
      .then((payload) => setProfiles(payload.data))
      .catch((requestError: unknown) => {
        if (
          requestError instanceof DOMException &&
          requestError.name === "AbortError"
        )
          return;
        setError(m.common.states.error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [m.common.states.error]);

  async function unblock(username: string) {
    setError("");
    const response = await edgeApiFetch(
      `/api/profiles/${encodeURIComponent(username)}/block`,
      { method: "DELETE" },
    );
    if (!response.ok) {
      setError(m.common.states.error);
      return;
    }
    setProfiles((current) =>
      current.filter((profile) => profile.username !== username),
    );
  }

  return (
    <section className="border-line bg-surface rounded-3xl border p-5 shadow-xs sm:p-7">
      <h2 className="text-2xl font-black tracking-[-0.035em]">
        {settingsMessages.blockedProfiles}
      </h2>
      {loading ? (
        <div
          className="bg-surface-strong mt-5 h-16 animate-pulse rounded-2xl motion-reduce:animate-none"
          role="status"
        />
      ) : profiles.length > 0 ? (
        <ul className="mt-5 grid gap-2">
          {profiles.map((profile) => (
            <li
              key={profile.username}
              className="bg-canvas flex items-center justify-between gap-3 rounded-2xl px-4 py-3"
            >
              <span className="min-w-0">
                <strong className="block truncate">
                  {profile.displayName}
                </strong>
                <span className="text-muted block truncate text-sm">
                  @{profile.username}
                </span>
              </span>
              <button
                type="button"
                onClick={() => void unblock(profile.username)}
                className="text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
              >
                <UserRoundX aria-hidden="true" className="size-4" />
                {m.profile.unblockProfile}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-muted mt-3 text-sm leading-6">
          {settingsMessages.noBlockedProfiles}
        </p>
      )}
      {error && (
        <p role="alert" className="text-danger mt-3 text-sm font-semibold">
          {error}
        </p>
      )}
    </section>
  );
}
