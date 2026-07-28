"use client";

import { Camera, CheckCircle2, ImagePlus, Trash2 } from "lucide-react";
import { type DragEvent, useEffect, useId, useRef, useState } from "react";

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
  const previewRef = useRef<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");

  function updateUrl(url: string | null) {
    setAvatarUrl(url);
    onAvatarUrlChange?.(url);
  }

  function clearPreview() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreviewUrl(null);
  }

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!store.hydrated || store.dataMode !== "supabase") return;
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
    // Callers can pass an inline setter; it must not refetch the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [m.avatar.loadError, store.dataMode, store.hydrated]);

  async function upload(file: File) {
    setError("");
    setSaved(false);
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

    clearPreview();
    const localPreview = URL.createObjectURL(file);
    previewRef.current = localPreview;
    setPreviewUrl(localPreview);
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
      if (!response.ok)
        throw new Error(payload.error?.message ?? "upload failed");
      mutationVersion.current += 1;
      updateUrl(payload.avatarUrl ?? null);
      clearPreview();
      setSaved(true);
    } catch {
      clearPreview();
      setError(m.avatar.uploadError);
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function remove() {
    setBusy(true);
    setSaved(false);
    mutationVersion.current += 1;
    setError("");
    try {
      const response = await fetch("/api/me/avatar", { method: "DELETE" });
      if (!response.ok) throw new Error("remove failed");
      mutationVersion.current += 1;
      clearPreview();
      updateUrl(null);
    } catch {
      setError(m.avatar.removeError);
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (busy || !store.hydrated) return;
    const file = event.dataTransfer.files[0];
    if (file) void upload(file);
  }

  const visibleUrl = previewUrl ?? avatarUrl;

  return (
    <div className="border-line bg-canvas overflow-hidden rounded-3xl border">
      <div className="grid gap-5 p-4 sm:grid-cols-[8rem_1fr] sm:items-center sm:p-5">
        <div className="relative mx-auto sm:mx-0">
          <Avatar
            displayName={displayName}
            url={visibleUrl}
            className="border-surface size-28 border-4 text-3xl shadow-lg"
          />
          <span className="bg-ink text-canvas border-canvas absolute right-0 bottom-0 grid size-9 place-items-center rounded-full border-2 shadow-md">
            <Camera aria-hidden="true" className="size-4" />
          </span>
        </div>

        <div className="min-w-0">
          <p className="font-black">{m.onboarding.avatarLabel}</p>
          <p id={descriptionId} className="text-muted mt-1 text-sm leading-6">
            {m.avatar.description}
          </p>

          <label
            onDragEnter={(event) => {
              event.preventDefault();
              if (!busy) setDragging(true);
            }}
            onDragOver={(event) => event.preventDefault()}
            onDragLeave={(event) => {
              if (!event.currentTarget.contains(event.relatedTarget as Node)) {
                setDragging(false);
              }
            }}
            onDrop={handleDrop}
            className={cn(
              "focus-within:outline-brand mt-4 flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-4 text-center transition-colors focus-within:outline-3",
              dragging
                ? "border-brand bg-brand-soft text-brand-ink"
                : "border-strong bg-surface hover:border-brand/60 hover:bg-brand-soft/50",
              (!store.hydrated || busy) &&
                "pointer-events-none cursor-wait opacity-65",
            )}
          >
            <ImagePlus aria-hidden="true" className="text-brand size-5" />
            <span className="mt-1 text-sm font-black">
              {busy ? m.avatar.uploading : m.avatar.dropTitle}
            </span>
            <span className="text-muted mt-0.5 text-xs">
              {m.avatar.dropDescription}
            </span>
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

          <div className="mt-3 flex min-h-10 flex-wrap items-center gap-2">
            {saved && (
              <p
                role="status"
                className="text-brand inline-flex items-center gap-1.5 text-sm font-bold"
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                {m.avatar.uploadSuccess}
              </p>
            )}
            {avatarUrl && !busy && (
              <button
                type="button"
                onClick={() => void remove()}
                className="text-danger hover:bg-danger-soft focus-visible:outline-danger ml-auto inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                {m.avatar.remove}
              </button>
            )}
          </div>
          {error && (
            <p role="alert" className="text-danger mt-2 text-sm font-semibold">
              {error}
            </p>
          )}
        </div>
      </div>
      {busy && (
        <span
          className="bg-brand block h-1 w-full origin-left animate-pulse motion-reduce:animate-none"
          aria-hidden="true"
        />
      )}
    </div>
  );
}
