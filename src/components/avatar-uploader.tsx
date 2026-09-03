"use client";

import { getAvatarMessages } from "@/i18n/messages/avatar";

import { Camera, CheckCircle2, ImagePlus, Trash2 } from "lucide-react";
import { type DragEvent, useEffect, useId, useRef, useState } from "react";

import { Avatar } from "@/components/avatar";
import { AvatarCropDialog } from "@/components/avatar-crop-dialog";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { getMessages, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";
import { announceAvatarChanged } from "@/modules/profiles/avatar-events";
import {
  AVATAR_PRESETS,
  type AvatarPreset,
} from "@/modules/profiles/avatar-presets";

const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const MAX_CLIENT_DIMENSION = 1600;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);

async function canvasToWebp(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
}

async function prepareAvatar(file: File) {
  const bitmap = await createImageBitmap(file);
  try {
    if (
      file.size <= MAX_UPLOAD_BYTES &&
      bitmap.width <= MAX_CLIENT_DIMENSION &&
      bitmap.height <= MAX_CLIENT_DIMENSION
    ) {
      return file;
    }
    const scale = Math.min(
      1,
      MAX_CLIENT_DIMENSION / Math.max(bitmap.width, bitmap.height),
    );
    const canvas = document.createElement("canvas");
    canvas.width = Math.max(1, Math.round(bitmap.width * scale));
    canvas.height = Math.max(1, Math.round(bitmap.height * scale));
    const context = canvas.getContext("2d");
    if (!context) throw new Error("IMAGE_PREPARATION_FAILED");
    context.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    let blob: Blob | null = null;
    for (const quality of [0.82, 0.72, 0.62]) {
      blob = await canvasToWebp(canvas, quality);
      if (blob && blob.size <= MAX_UPLOAD_BYTES) break;
    }
    if (!blob || blob.size > MAX_UPLOAD_BYTES) {
      throw new Error("IMAGE_PREPARATION_FAILED");
    }
    return new File([blob], "avatar.webp", {
      type: "image/webp",
      lastModified: Date.now(),
    });
  } finally {
    bitmap.close();
  }
}

type AvatarUploaderProps = {
  locale: Locale;
  displayName: string;
  onAvatarUrlChange?: (url: string | null) => void;
};

export function AvatarUploader(props: AvatarUploaderProps) {
  const store = useDemoStore();
  return (
    <AccountAvatarUploader
      key={`${store.dataMode}:${store.accountId}`}
      {...props}
    />
  );
}

function AccountAvatarUploader({
  locale,
  displayName,
  onAvatarUrlChange,
}: AvatarUploaderProps) {
  const m = getMessages(locale);
  const avatarMessages = getAvatarMessages(locale);
  const store = useDemoStore();
  const descriptionId = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const mutationVersion = useRef(0);
  const previewRef = useRef<string | null>(null);
  const active = useRef(true);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [selectedPresetId, setSelectedPresetId] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [dragging, setDragging] = useState(false);
  const [saved, setSaved] = useState(false);
  const [error, setError] = useState("");
  const [cropFile, setCropFile] = useState<{
    file: File;
    accountId: string | null;
  } | null>(null);

  function selectPhoto(file: File) {
    setError("");
    setSaved(false);
    if (!ACCEPTED_TYPES.has(file.type))
      return setError(avatarMessages.typeError);
    if (file.size > MAX_SOURCE_BYTES) return setError(avatarMessages.sizeError);
    if (!store.hydrated || !store.authenticated)
      return setError(avatarMessages.signInRequired);
    setCropFile({ file, accountId: store.accountId });
  }

  function cancelCrop() {
    setCropFile(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  async function adjustPhoto() {
    if (!avatarUrl || busy) return;
    setBusy(true);
    try {
      const response = await fetch(avatarUrl, {
        signal: AbortSignal.timeout(8000),
      });
      if (!response.ok) throw new Error("Photo unavailable");
      const blob = await response.blob();
      if (!active.current) return;
      selectPhoto(new File([blob], "avatar", { type: blob.type }));
    } catch {
      if (!active.current) return;
      setError(avatarMessages.loadError);
    } finally {
      if (active.current) setBusy(false);
    }
  }

  function updateUrl(url: string | null) {
    setAvatarUrl(url);
    onAvatarUrlChange?.(url);
    announceAvatarChanged(url);
  }

  function clearPreview() {
    if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    previewRef.current = null;
    setPreviewUrl(null);
  }

  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
    };
  }, []);

  useEffect(() => {
    if (!store.hydrated || store.dataMode !== "supabase") return;
    let active = true;
    const requestVersion = mutationVersion.current;
    void edgeApiFetch("/api/me/avatar", { cache: "no-store" })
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
        if (active) setError(avatarMessages.loadError);
      });
    return () => {
      active = false;
    };
    // Callers can pass an inline setter; it must not refetch the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [avatarMessages.loadError, store.dataMode, store.hydrated]);

  async function upload(file: File, presetId: string | null = null) {
    if (!active.current) return;
    setError("");
    setSaved(false);
    if (!ACCEPTED_TYPES.has(file.type)) {
      setError(avatarMessages.typeError);
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setError(avatarMessages.sizeError);
      return;
    }
    if (
      store.hydrated &&
      (store.dataMode !== "supabase" || !store.authenticated)
    ) {
      setError(avatarMessages.signInRequired);
      return;
    }

    clearPreview();
    const localPreview = URL.createObjectURL(file);
    previewRef.current = localPreview;
    setPreviewUrl(localPreview);
    setBusy(true);
    mutationVersion.current += 1;
    try {
      const prepared = await prepareAvatar(file);
      if (!active.current) return;
      const body = new FormData();
      body.set("avatar", prepared);
      const response = await edgeApiFetch(
        "/api/me/avatar",
        {
          method: "POST",
          body,
        },
        store.accountId,
      );
      const payload = (await response.json()) as {
        avatarUrl?: string | null;
        error?: { code?: string; message?: string };
      };
      if (!active.current) return;
      if (!response.ok) {
        const message =
          payload.error?.code === "AVATAR_TOO_LARGE"
            ? avatarMessages.preparationError
            : payload.error?.code === "AVATAR_INVALID"
              ? (payload.error.message ?? avatarMessages.typeError)
              : payload.error?.code === "AUTH_REQUIRED"
                ? avatarMessages.signInRequired
                : payload.error?.code === "AVATAR_RATE_LIMITED"
                  ? avatarMessages.rateLimited
                  : avatarMessages.uploadError;
        throw new Error(message);
      }
      mutationVersion.current += 1;
      updateUrl(payload.avatarUrl ?? null);
      setSelectedPresetId(presetId);
      clearPreview();
      setSaved(true);
    } catch (uploadError) {
      if (!active.current) return;
      clearPreview();
      setError(
        uploadError instanceof Error &&
          uploadError.message !== "IMAGE_PREPARATION_FAILED"
          ? uploadError.message
          : avatarMessages.preparationError,
      );
    } finally {
      if (active.current) {
        setBusy(false);
        if (inputRef.current) inputRef.current.value = "";
      }
    }
  }

  async function remove() {
    setBusy(true);
    setSaved(false);
    mutationVersion.current += 1;
    setError("");
    try {
      const response = await edgeApiFetch(
        "/api/me/avatar",
        {
          method: "DELETE",
        },
        store.accountId,
      );
      if (!active.current) return;
      if (!response.ok) throw new Error("remove failed");
      mutationVersion.current += 1;
      clearPreview();
      updateUrl(null);
      setSelectedPresetId(null);
    } catch {
      if (active.current) setError(avatarMessages.removeError);
    } finally {
      if (active.current) setBusy(false);
    }
  }

  async function choosePreset(preset: AvatarPreset) {
    setError("");
    setSaved(false);
    if (store.dataMode === "fixture") {
      updateUrl(preset.src);
      setSelectedPresetId(preset.id);
      setSaved(true);
      return;
    }
    if (!store.authenticated) {
      setError(avatarMessages.signInRequired);
      return;
    }

    setBusy(true);
    try {
      const source = await fetch(preset.src, { cache: "force-cache" });
      if (!source.ok) throw new Error(avatarMessages.preparationError);
      const file = new File([await source.blob()], "avatar.webp", {
        type: "image/webp",
      });
      if (!active.current) return;
      setBusy(false);
      await upload(file, preset.id);
    } catch (presetError) {
      if (!active.current) return;
      setError(
        presetError instanceof Error
          ? presetError.message
          : avatarMessages.uploadError,
      );
    } finally {
      if (active.current) setBusy(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDragging(false);
    if (busy || !store.hydrated) return;
    const file = event.dataTransfer.files[0];
    if (file) selectPhoto(file);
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
            {avatarMessages.description}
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
              {busy ? avatarMessages.uploading : avatarMessages.dropTitle}
            </span>
            <span className="text-muted mt-0.5 text-xs">
              {avatarMessages.dropDescription}
            </span>
            <input
              ref={inputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              aria-label={m.onboarding.avatarLabel}
              aria-describedby={descriptionId}
              disabled={busy || !store.hydrated || !store.authenticated}
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) selectPhoto(file);
              }}
            />
          </label>

          <div className="mt-3 flex min-h-10 flex-wrap items-center gap-2">
            {avatarUrl && !busy && (
              <button
                type="button"
                onClick={() => void adjustPhoto()}
                className="text-brand min-h-10 rounded-xl px-3 text-sm font-bold"
              >
                Adjust photo
              </button>
            )}
            {saved && (
              <p
                role="status"
                className="text-brand inline-flex items-center gap-1.5 text-sm font-bold"
              >
                <CheckCircle2 aria-hidden="true" className="size-4" />
                {avatarMessages.uploadSuccess}
              </p>
            )}
            {avatarUrl && !busy && (
              <button
                type="button"
                onClick={() => void remove()}
                className="text-danger hover:bg-danger-soft focus-visible:outline-danger ml-auto inline-flex min-h-10 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3"
              >
                <Trash2 aria-hidden="true" className="size-4" />
                {avatarMessages.remove}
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
      <fieldset className="border-line border-t px-4 py-5 sm:px-5">
        <legend className="px-1 font-black">Choose a character</legend>
        <p className="text-muted mt-1 text-sm leading-6">
          Pick one now, upload your own photo, or change it later in Settings.
        </p>
        <div className="mt-4 grid grid-cols-3 gap-3 sm:grid-cols-5">
          {AVATAR_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              disabled={busy || !store.hydrated}
              onClick={() => void choosePreset(preset)}
              className={cn(
                "border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand rounded-2xl border p-2 text-center disabled:cursor-wait disabled:opacity-60",
                selectedPresetId === preset.id && "border-brand bg-brand-soft",
              )}
              aria-pressed={selectedPresetId === preset.id}
            >
              {/* Presets are first-party immutable static assets. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={preset.src}
                alt=""
                className="mx-auto aspect-square w-full rounded-xl object-cover"
              />
              <span className="mt-2 block text-[0.68rem] leading-4 font-bold">
                {preset.name}
              </span>
            </button>
          ))}
        </div>
      </fieldset>
      {busy && (
        <span
          className="bg-brand block h-1 w-full origin-left animate-pulse motion-reduce:animate-none"
          aria-hidden="true"
        />
      )}
      {cropFile && cropFile.accountId === store.accountId && (
        <AvatarCropDialog
          file={cropFile.file}
          onCancel={cancelCrop}
          onSave={async (file) => {
            cancelCrop();
            await upload(file);
          }}
        />
      )}
    </div>
  );
}
