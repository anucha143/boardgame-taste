"use client";

import { ImagePlus, Trash2 } from "lucide-react";
import { useEffect, useId, useRef, useState } from "react";

import { Avatar } from "@/components/avatar";
import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";

const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

export function AvatarUploader({
  locale,
  displayName,
  onAvatarUrlChange,
}: {
  locale: Locale;
  displayName: string;
  onAvatarUrlChange?: (url: string | null) => void;
}) {
  const m = getMessages(locale);
  const store = useDemoStore();
  const descriptionId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const mutationVersion = useRef(0);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  function updateUrl(url: string | null) {
    setAvatarUrl(url);
    onAvatarUrlChange?.(url);
  }

  useEffect(() => {
    if (
      !store.hydrated ||
      store.dataMode !== "supabase"
    ) {
      return;
    }
    let active = true;
    const requestVersion = mutationVersion.current;
    void fetch("/api/me/avatar", { cache: "no-store" })
      .then(async (response) => {
        if (!response.ok) throw new Error("avatar load failed");
        return (await response.json()) as { avatarUrl: string | null };
      })
      .then((payload) => {
        if (active && mutationVersion.current === requestVersion) {
          updateUrl(payload.avatarUrl);
        }
      })
      .catch(() => {
        if (active) setError(m.avatar.loadError);
      });
    return () => {
      active = false;
    };
    // The callback is deliberately not a dependency: callers can pass an
    // inline setter without refetching the same signed URL every render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.avatar.loadError, store.dataMode, store.hydrated]);

  async function upload(file: File) {
    setError("");
    if (!ACCEPTED_TYPES.has(file.type)) {
      setError(m.avatar.typeError);
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(m.avatar.sizeError);
      return;
    }
    if (store.hydrated && store.dataMode !== "supabase") {
      setError(m.avatar.signInRequired);
      return;
    }

    setBusy(true);
    mutationVersion.current += 1;
    try {
      const body = new FormData();
      body.set("avatar", file);
      const response = await fetch("/api/me/avatar", { method: "POST", body });
      const payload = (await response.json()) as {
        avatarUrl?: string | null;
        error?: { message?: string };
      };
      if (!response.ok) throw new Error(payload.error?.message ?? "upload failed");
      mutationVersion.current += 1;
      updateUrl(payload.avatarUrl ?? null);
    } catch {
      setError(m.avatar.uploadError);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    mutationVersion.current += 1;
    setError("");
    try {
      const response = await fetch("/api/me/avatar", { method: "DELETE" });
      if (!response.ok) throw new Error("remove failed");
      mutationVersion.current += 1;
      updateUrl(null);
    } catch {
      setError(m.avatar.removeError);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-col gap-4 rounded-2xl border border-line bg-canvas p-4 sm:flex-row sm:items-center">
      <Avatar
        displayName={displayName}
        url={avatarUrl}
        className="size-20 text-xl"
      />
      <div className="min-w-0 flex-1">
        <p className="font-black">{m.onboarding.avatarLabel}</p>
        <p id={descriptionId} className="mt-1 text-sm leading-6 text-muted">
          {m.avatar.description}
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <label
            className={cn(
              "inline-flex min-h-11 cursor-pointer items-center gap-2 rounded-xl border border-strong bg-surface px-4 text-sm font-bold hover:bg-surface-strong focus-within:outline-3 focus-within:outline-brand",
              !store.hydrated && "pointer-events-none opacity-60",
            )}
          >
            <ImagePlus aria-hidden="true" className="size-4" />
            {!store.hydrated
              ? m.common.states.loading
              : busy
                ? m.common.states.saving
                : m.avatar.upload}
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={m.onboarding.avatarLabel}
              aria-describedby={descriptionId}
              disabled={busy || !store.hydrated}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void upload(file);
              }}
            />
          </label>
          {avatarUrl && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void remove()}
              className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-danger hover:bg-danger-soft focus-visible:outline-3 focus-visible:outline-danger disabled:opacity-60"
            >
              <Trash2 aria-hidden="true" className="size-4" />
              {m.avatar.remove}
            </button>
          )}
        </div>
        {error && (
          <p role="alert" className="mt-3 text-sm font-semibold text-danger">
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
