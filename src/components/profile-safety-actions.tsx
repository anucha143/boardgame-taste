"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Flag, UserRoundX } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { useDemoStore } from "@/modules/demo/store";

export function ProfileSafetyActions({
  locale,
  username,
  ownerOnly = false,
}: {
  locale: Locale;
  username: string;
  ownerOnly?: boolean;
}) {
  const m = getMessages(locale);
  const { dataMode, authenticated, hydrated, profile } = useDemoStore();
  const own =
    authenticated && profile.username.toLowerCase() === username.toLowerCase();
  const [blocked, setBlocked] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (own || dataMode !== "supabase" || !hydrated || !authenticated) return;
    const controller = new AbortController();
    void edgeApiFetch(`/api/profiles/${encodeURIComponent(username)}/block`, {
      headers: { accept: "application/json" },
      signal: controller.signal,
    })
      .then(async (response) => {
        if (!response.ok) return;
        const payload = (await response.json()) as { blocked: boolean };
        setBlocked(payload.blocked);
      })
      .catch(() => undefined);
    return () => controller.abort();
  }, [authenticated, dataMode, hydrated, username, own]);

  async function setBlock(next: boolean) {
    if (own || !hydrated) return;
    if (dataMode === "supabase" && !authenticated) {
      const nextPath = `${window.location.pathname}${window.location.search}`;
      window.location.assign(
        `${localizedPath(locale, "/auth/sign-in")}?next=${encodeURIComponent(nextPath)}`,
      );
      return;
    }
    if (dataMode === "fixture") {
      setBlocked(next);
      return;
    }
    setWorking(true);
    setError("");
    try {
      const response = await edgeApiFetch(
        `/api/profiles/${encodeURIComponent(username)}/block`,
        { method: next ? "POST" : "DELETE" },
      );
      if (!response.ok) throw new Error("block failed");
      setBlocked(next);
    } catch {
      setError(m.common.states.error);
    } finally {
      setWorking(false);
    }
  }

  if (!hydrated || (ownerOnly && !own)) return null;
  if (own)
    return (
      <div className="bg-brand-soft flex flex-wrap items-center gap-x-4 gap-y-2 rounded-2xl p-4">
        <p className="text-sm font-bold">This is your profile</p>
        <Link
          href={localizedPath(locale, "/settings?section=profile")}
          className="text-brand min-h-11 content-center font-bold underline"
        >
          Edit profile
        </Link>
        <Link
          href={localizedPath(locale, "/settings?section=privacy")}
          className="text-brand min-h-11 content-center font-bold underline"
        >
          Privacy settings
        </Link>
      </div>
    );

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Link
        href={
          `${localizedPath(locale, "/report")}?profile=${encodeURIComponent(username)}` as never
        }
        className="text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
      >
        <Flag aria-hidden="true" className="size-4" />
        {m.profile.reportProfile}
      </Link>
      {blocked ? (
        <button
          type="button"
          disabled={working}
          onClick={() => void setBlock(false)}
          className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3 disabled:opacity-60"
        >
          <UserRoundX aria-hidden="true" className="size-4" />
          {m.profile.unblockProfile}
        </button>
      ) : (
        <AlertDialog.Root>
          <AlertDialog.Trigger className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3">
            <UserRoundX aria-hidden="true" className="size-4" />
            {m.profile.blockProfile}
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Backdrop className="bg-ink/45 fixed inset-0 z-50 backdrop-blur-[2px]" />
            <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
              <AlertDialog.Popup className="border-line bg-surface shadow-card w-full max-w-md rounded-3xl border p-6 outline-none">
                <AlertDialog.Title className="text-2xl font-black">
                  {m.profile.blockProfile}
                </AlertDialog.Title>
                <AlertDialog.Description className="text-muted mt-2 leading-7">
                  {m.profile.blockConfirm}
                </AlertDialog.Description>
                <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <AlertDialog.Close className="border-line hover:bg-surface-strong min-h-11 rounded-xl border px-4 font-bold">
                    {m.common.actions.cancel}
                  </AlertDialog.Close>
                  <AlertDialog.Close
                    onClick={() => void setBlock(true)}
                    className="bg-ink text-canvas min-h-11 rounded-xl px-4 font-bold"
                  >
                    {m.profile.blockProfile}
                  </AlertDialog.Close>
                </div>
              </AlertDialog.Popup>
            </AlertDialog.Viewport>
          </AlertDialog.Portal>
        </AlertDialog.Root>
      )}
      {error && (
        <p role="alert" className="text-danger px-3 text-sm font-semibold">
          {error}
        </p>
      )}
    </div>
  );
}
