"use client";

import { UserRoundX } from "lucide-react";
import { useEffect, useState } from "react";

import { getMessages, type Locale } from "@/i18n";

interface BlockedProfile {
  username: string;
  displayName: string;
}

export function BlockedProfiles({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const [profiles, setProfiles] = useState<BlockedProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const controller = new AbortController();
    void fetch("/api/me/blocks", {
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) throw new Error("blocks unavailable");
        return (await response.json()) as { data: BlockedProfile[] };
      })
      .then((payload) => setProfiles(payload.data))
      .catch((requestError: unknown) => {
        if (requestError instanceof DOMException && requestError.name === "AbortError") return;
        setError(m.common.states.error);
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [m.common.states.error]);

  async function unblock(username: string) {
    setError("");
    const response = await fetch(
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
    <section className="rounded-3xl border border-line bg-surface p-5 shadow-xs sm:p-7">
      <h2 className="text-2xl font-black tracking-[-0.035em]">
        {m.settings.blockedProfiles}
      </h2>
      {loading ? (
        <div
          className="mt-5 h-16 animate-pulse rounded-2xl bg-surface-strong motion-reduce:animate-none"
          role="status"
        />
      ) : profiles.length > 0 ? (
        <ul className="mt-5 grid gap-2">
          {profiles.map((profile) => (
            <li
              key={profile.username}
              className="flex items-center justify-between gap-3 rounded-2xl bg-canvas px-4 py-3"
            >
              <span className="min-w-0">
                <strong className="block truncate">{profile.displayName}</strong>
                <span className="block truncate text-sm text-muted">
                  @{profile.username}
                </span>
              </span>
              <button
                type="button"
                onClick={() => void unblock(profile.username)}
                className="inline-flex min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-bold text-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand"
              >
                <UserRoundX aria-hidden="true" className="size-4" />
                {m.profile.unblockProfile}
              </button>
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm leading-6 text-muted">
          {m.settings.noBlockedProfiles}
        </p>
      )}
      {error && (
        <p role="alert" className="mt-3 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </section>
  );
}
