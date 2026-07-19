"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Flag, UserRoundX } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { getMessages, localizedPath, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function ProfileSafetyActions({
  locale,
  username,
}: {
  locale: Locale;
  username: string;
}) {
  const m = getMessages(locale);
  const { dataMode, authenticated, hydrated } = useDemoStore();
  const [blocked, setBlocked] = useState(false);
  const [working, setWorking] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (dataMode !== "supabase" || !hydrated || !authenticated) return;
    const controller = new AbortController();
    void fetch(`/api/profiles/${encodeURIComponent(username)}/block`, {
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
  }, [authenticated, dataMode, hydrated, username]);

  async function setBlock(next: boolean) {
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
      const response = await fetch(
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

  return (
    <div className="grid gap-2">
      <Link
        href={`${localizedPath(locale, "/report")}?profile=${encodeURIComponent(username)}` as never}
        className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-muted hover:bg-danger-soft hover:text-danger focus-visible:outline-3 focus-visible:outline-brand"
      >
        <Flag aria-hidden="true" className="size-4" />
        {m.profile.reportProfile}
      </Link>
      {blocked ? (
        <button
          type="button"
          disabled={working}
          onClick={() => void setBlock(false)}
          className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-3 focus-visible:outline-brand disabled:opacity-60"
        >
          <UserRoundX aria-hidden="true" className="size-4" />
          {m.profile.unblockProfile}
        </button>
      ) : (
        <AlertDialog.Root>
          <AlertDialog.Trigger className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-3 focus-visible:outline-brand">
            <UserRoundX aria-hidden="true" className="size-4" />
            {m.profile.blockProfile}
          </AlertDialog.Trigger>
          <AlertDialog.Portal>
            <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px]" />
            <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
              <AlertDialog.Popup className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-card outline-none">
                <AlertDialog.Title className="text-2xl font-black">
                  {m.profile.blockProfile}
                </AlertDialog.Title>
                <AlertDialog.Description className="mt-2 leading-7 text-muted">
                  {m.profile.blockConfirm}
                </AlertDialog.Description>
                <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
                  <AlertDialog.Close className="min-h-11 rounded-xl border border-line px-4 font-bold hover:bg-surface-strong">
                    {m.common.actions.cancel}
                  </AlertDialog.Close>
                  <AlertDialog.Close
                    onClick={() => void setBlock(true)}
                    className="min-h-11 rounded-xl bg-ink px-4 font-bold text-canvas"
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
        <p role="alert" className="px-3 text-sm font-semibold text-danger">
          {error}
        </p>
      )}
    </div>
  );
}
