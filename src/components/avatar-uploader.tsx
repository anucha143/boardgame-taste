"use client";

import { Dialog } from "@base-ui/react/dialog";
import {
  Camera,
  Check,
  CheckCircle2,
  ImagePlus,
  Move,
  RotateCcw,
  Trash2,
  X,
  ZoomIn,
} from "lucide-react";
import {
  type DragEvent,
  type PointerEvent as ReactPointerEvent,
  useEffect,
  useId,
  useRef,
  useState,
} from "react";

import { Avatar } from "@/components/avatar";
import { getMessages, type Locale } from "@/i18n";
import {
  clampAvatarPosition,
  getAvatarCropFrame,
  getRenderedImagePercent,
  type AvatarCrop,
  type ImageSize,
} from "@/lib/avatar-crop";
import { cn } from "@/lib/utils";
import { useDemoStore } from "@/modules/demo/store";
import { notifyAvatarChanged } from "@/modules/profiles/avatar-events";
import {
  AVATAR_PRESETS,
  type AvatarPreset,
} from "@/modules/profiles/avatar-presets";

const MAX_SOURCE_BYTES = 12 * 1024 * 1024;
const MAX_UPLOAD_BYTES = 2 * 1024 * 1024;
const OUTPUT_SIZE = 512;
const ACCEPTED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const DEFAULT_CROP: AvatarCrop = {
  zoom: 1,
  positionX: 0,
  positionY: 0,
};

async function canvasToWebp(canvas: HTMLCanvasElement, quality: number) {
  return new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, "image/webp", quality),
  );
}

async function cropAvatar(file: File, crop: AvatarCrop) {
  const bitmap = await createImageBitmap(file);
  try {
    const frame = getAvatarCropFrame(
      { width: bitmap.width, height: bitmap.height },
      crop,
    );
    const canvas = document.createElement("canvas");
    canvas.width = OUTPUT_SIZE;
    canvas.height = OUTPUT_SIZE;
    const context = canvas.getContext("2d");
    if (!context) throw new Error("IMAGE_PREPARATION_FAILED");
    context.imageSmoothingEnabled = true;
    context.imageSmoothingQuality = "high";
    context.drawImage(
      bitmap,
      frame.sourceX,
      frame.sourceY,
      frame.sourceSize,
      frame.sourceSize,
      0,
      0,
      OUTPUT_SIZE,
      OUTPUT_SIZE,
    );

    let blob: Blob | null = null;
    for (const quality of [0.88, 0.8, 0.72]) {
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
  const cropViewportRef = useRef<HTMLDivElement>(null);
  const mutationVersion = useRef(0);
  const previewRef = useRef<string | null>(null);
  const editorUrlRef = useRef<string | null>(null);
  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    positionX: number;
    positionY: number;
  } | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [editorFile, setEditorFile] = useState<File | null>(null);
  const [editorUrl, setEditorUrl] = useState<string | null>(null);
  const [editorSize, setEditorSize] = useState<ImageSize | null>(null);
  const [crop, setCrop] = useState<AvatarCrop>(DEFAULT_CROP);
  const [busy, setBusy] = useState(false);
  const [draggingFile, setDraggingFile] = useState(false);
  const [draggingCrop, setDraggingCrop] = useState(false);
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

  function clearEditor() {
    if (editorUrlRef.current) URL.revokeObjectURL(editorUrlRef.current);
    editorUrlRef.current = null;
    setEditorFile(null);
    setEditorUrl(null);
    setEditorSize(null);
    setCrop(DEFAULT_CROP);
    dragRef.current = null;
    setDraggingCrop(false);
  }

  useEffect(
    () => () => {
      if (previewRef.current) URL.revokeObjectURL(previewRef.current);
      if (editorUrlRef.current) URL.revokeObjectURL(editorUrlRef.current);
    },
    [],
  );

  useEffect(() => {
    if (!store.hydrated || store.dataMode !== "supabase") return;
    let active = true;
    const requestVersion = mutationVersion.current;
    void fetch("/api/me/avatar", { cache: "no-store" })
      .then(async (response) => {
        const payload = (await response.json()) as {
          avatarUrl?: string | null;
          error?: { code?: string };
        };
        if (!response.ok) {
          throw new Error(
            payload.error?.code === "ACCOUNT_DELETION_PENDING"
              ? m.avatar.accountDeletionPending
              : m.avatar.loadError,
          );
        }
        return { avatarUrl: payload.avatarUrl ?? null };
      })
      .then((payload) => {
        if (active && mutationVersion.current === requestVersion) {
          updateUrl(payload.avatarUrl);
        }
      })
      .catch((loadError: unknown) => {
        if (active) {
          setError(
            loadError instanceof Error ? loadError.message : m.avatar.loadError,
          );
        }
      });
    return () => {
      active = false;
    };
    // Callers can pass an inline setter; it must not refetch the URL.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    m.avatar.accountDeletionPending,
    m.avatar.loadError,
    store.dataMode,
    store.hydrated,
  ]);

  async function chooseFile(file: File) {
    setError("");
    setSaved(false);
    if (!ACCEPTED_TYPES.has(file.type)) {
      setError(m.avatar.typeError);
      return;
    }
    if (file.size > MAX_SOURCE_BYTES) {
      setError(m.avatar.sizeError);
      return;
    }
    if (
      store.hydrated &&
      (store.dataMode !== "supabase" || !store.authenticated)
    ) {
      setError(m.avatar.signInRequired);
      return;
    }

    try {
      const bitmap = await createImageBitmap(file);
      const size = { width: bitmap.width, height: bitmap.height };
      bitmap.close();
      if (size.width < 1 || size.height < 1) {
        throw new Error("IMAGE_PREPARATION_FAILED");
      }
      clearEditor();
      const url = URL.createObjectURL(file);
      editorUrlRef.current = url;
      setEditorFile(file);
      setEditorUrl(url);
      setEditorSize(size);
      setCrop(DEFAULT_CROP);
    } catch {
      setError(m.avatar.preparationError);
    }
  }

  async function saveCrop() {
    if (!editorFile || !editorSize) return;
    setBusy(true);
    setError("");
    setSaved(false);
    mutationVersion.current += 1;
    try {
      const prepared = await cropAvatar(editorFile, crop);
      clearPreview();
      const localPreview = URL.createObjectURL(prepared);
      previewRef.current = localPreview;
      setPreviewUrl(localPreview);
      clearEditor();

      const body = new FormData();
      body.set("avatar", prepared);
      const response = await fetch("/api/me/avatar", {
        method: "POST",
        body,
      });
      const payload = (await response.json()) as {
        avatarUrl?: string | null;
        error?: { code?: string; message?: string };
      };
      if (!response.ok) {
        const message =
          payload.error?.code === "AVATAR_TOO_LARGE"
            ? m.avatar.preparationError
            : payload.error?.code === "AVATAR_INVALID"
              ? (payload.error.message ?? m.avatar.typeError)
              : payload.error?.code === "AUTH_REQUIRED"
                ? m.avatar.signInRequired
                : payload.error?.code === "ACCOUNT_DELETION_PENDING"
                  ? m.avatar.accountDeletionPending
                  : payload.error?.code === "AVATAR_RATE_LIMITED"
                    ? m.avatar.rateLimited
                    : m.avatar.uploadError;
        throw new Error(message);
      }
      mutationVersion.current += 1;
      updateUrl(payload.avatarUrl ?? null);
      notifyAvatarChanged(payload.avatarUrl ?? null);
      clearPreview();
      setSaved(true);
    } catch (uploadError) {
      clearPreview();
      setError(
        uploadError instanceof Error &&
          uploadError.message !== "IMAGE_PREPARATION_FAILED"
          ? uploadError.message
          : m.avatar.preparationError,
      );
    } finally {
      setBusy(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  }

  async function choosePreset(preset: AvatarPreset) {
    setBusy(true);
    setError("");
    setSaved(false);
    mutationVersion.current += 1;
    try {
      if (store.dataMode === "fixture") {
        updateUrl(preset.src);
        notifyAvatarChanged(preset.src);
        setSaved(true);
        return;
      }
      if (!store.authenticated) throw new Error(m.avatar.signInRequired);
      const source = await fetch(preset.src, { cache: "force-cache" });
      if (!source.ok) throw new Error(m.avatar.preparationError);
      const body = new FormData();
      body.set(
        "avatar",
        new File([await source.blob()], "avatar.webp", {
          type: "image/webp",
        }),
      );
      const response = await fetch("/api/me/avatar", { method: "POST", body });
      const payload = (await response.json().catch(() => null)) as {
        avatarUrl?: string | null;
        error?: { code?: string };
      } | null;
      if (!response.ok) {
        throw new Error(
          payload?.error?.code === "AVATAR_RATE_LIMITED"
            ? m.avatar.rateLimited
            : m.avatar.uploadError,
        );
      }
      const nextUrl = payload?.avatarUrl ?? null;
      updateUrl(nextUrl);
      notifyAvatarChanged(nextUrl);
      setSaved(true);
    } catch (presetError) {
      setError(
        presetError instanceof Error
          ? presetError.message
          : m.avatar.uploadError,
      );
    } finally {
      setBusy(false);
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
      notifyAvatarChanged(null);
    } catch {
      setError(m.avatar.removeError);
    } finally {
      setBusy(false);
    }
  }

  function handleDrop(event: DragEvent<HTMLLabelElement>) {
    event.preventDefault();
    setDraggingFile(false);
    if (busy || !store.hydrated) return;
    const file = event.dataTransfer.files[0];
    if (file) void chooseFile(file);
  }

  function handleCropPointerDown(event: ReactPointerEvent<HTMLDivElement>) {
    if (!editorSize) return;
    event.currentTarget.setPointerCapture(event.pointerId);
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      startY: event.clientY,
      positionX: crop.positionX,
      positionY: crop.positionY,
    };
    setDraggingCrop(true);
  }

  function handleCropPointerMove(event: ReactPointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const viewport = cropViewportRef.current;
    if (!drag || drag.pointerId !== event.pointerId || !viewport || !editorSize)
      return;
    const rect = viewport.getBoundingClientRect();
    const rendered = getRenderedImagePercent(editorSize, crop.zoom);
    const maxOffsetX = Math.max(0, (rendered.width - 100) / 2);
    const maxOffsetY = Math.max(0, (rendered.height - 100) / 2);
    const deltaXPercent = ((event.clientX - drag.startX) / rect.width) * 100;
    const deltaYPercent = ((event.clientY - drag.startY) / rect.height) * 100;
    setCrop((current) => ({
      ...current,
      positionX:
        maxOffsetX === 0
          ? 0
          : clampAvatarPosition(
              drag.positionX + (deltaXPercent / maxOffsetX) * 100,
            ),
      positionY:
        maxOffsetY === 0
          ? 0
          : clampAvatarPosition(
              drag.positionY + (deltaYPercent / maxOffsetY) * 100,
            ),
    }));
  }

  function finishCropDrag(event: ReactPointerEvent<HTMLDivElement>) {
    if (dragRef.current?.pointerId !== event.pointerId) return;
    dragRef.current = null;
    setDraggingCrop(false);
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
  }

  const visibleUrl = previewUrl ?? avatarUrl;
  const renderedImage = editorSize
    ? getRenderedImagePercent(editorSize, crop.zoom)
    : null;
  const maxOffsetX = renderedImage
    ? Math.max(0, (renderedImage.width - 100) / 2)
    : 0;
  const maxOffsetY = renderedImage
    ? Math.max(0, (renderedImage.height - 100) / 2)
    : 0;
  const editorImageStyle = renderedImage
    ? {
        width: `${renderedImage.width}%`,
        height: `${renderedImage.height}%`,
        left: `calc(50% + ${(crop.positionX / 100) * maxOffsetX}%)`,
        top: `calc(50% + ${(crop.positionY / 100) * maxOffsetY}%)`,
      }
    : undefined;
  const uploaderDisabled =
    busy ||
    !store.hydrated ||
    (store.dataMode === "supabase" && !store.authenticated);

  return (
    <>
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
                if (!uploaderDisabled) setDraggingFile(true);
              }}
              onDragOver={(event) => event.preventDefault()}
              onDragLeave={(event) => {
                if (
                  !event.currentTarget.contains(event.relatedTarget as Node)
                ) {
                  setDraggingFile(false);
                }
              }}
              onDrop={handleDrop}
              className={cn(
                "focus-within:outline-brand mt-4 flex min-h-24 cursor-pointer flex-col items-center justify-center rounded-2xl border border-dashed px-4 py-4 text-center transition-colors focus-within:outline-3",
                draggingFile
                  ? "border-brand bg-brand-soft text-brand-ink"
                  : "border-strong bg-surface hover:border-brand/60 hover:bg-brand-soft/50",
                uploaderDisabled &&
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
              <span className="border-line bg-canvas mt-3 rounded-xl border px-3 py-2 text-xs font-bold">
                {m.avatar.upload}
              </span>
              <input
                ref={inputRef}
                type="file"
                accept="image/jpeg,image/png,image/webp"
                aria-label={m.onboarding.avatarLabel}
                aria-describedby={descriptionId}
                disabled={uploaderDisabled}
                className="sr-only"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) void chooseFile(file);
                  event.currentTarget.value = "";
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
              <p
                role="alert"
                className="text-danger mt-2 text-sm font-semibold"
              >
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
                disabled={uploaderDisabled}
                onClick={() => void choosePreset(preset)}
                className="border-line bg-surface hover:border-brand hover:bg-brand-soft focus-visible:outline-brand group rounded-2xl border p-2 text-center disabled:cursor-wait disabled:opacity-60"
              >
                {/* Presets are first-party, immutable local assets. */}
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
      </div>

      <Dialog.Root
        open={Boolean(editorUrl)}
        onOpenChange={(open) => {
          if (!open && !busy) clearEditor();
        }}
      >
        <Dialog.Portal>
          <Dialog.Backdrop className="bg-ink/55 fixed inset-0 z-50 backdrop-blur-[3px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
          <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
            <Dialog.Popup className="border-line bg-surface shadow-card relative w-full max-w-xl rounded-[2rem] border p-5 outline-none sm:p-7">
              <button
                type="button"
                onClick={clearEditor}
                disabled={busy}
                aria-label={m.common.accessibility.closeDialog}
                className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand absolute top-3 right-3 grid size-11 place-items-center rounded-xl focus-visible:outline-3 disabled:opacity-50"
              >
                <X aria-hidden="true" className="size-5" />
              </button>
              <span className="bg-brand-soft text-brand grid size-11 place-items-center rounded-2xl">
                <Move aria-hidden="true" className="size-5" />
              </span>
              <Dialog.Title className="mt-4 pr-12 text-2xl font-black tracking-[-0.035em] sm:text-3xl">
                {m.avatar.editTitle}
              </Dialog.Title>
              <Dialog.Description className="text-muted mt-2 leading-7 text-pretty">
                {m.avatar.editDescription}
              </Dialog.Description>

              <div className="mx-auto mt-6 w-full max-w-xs rounded-full bg-black/10 p-2 shadow-inner">
                <div
                  ref={cropViewportRef}
                  onPointerDown={handleCropPointerDown}
                  onPointerMove={handleCropPointerMove}
                  onPointerUp={finishCropDrag}
                  onPointerCancel={finishCropDrag}
                  className={cn(
                    "border-surface relative aspect-square touch-none overflow-hidden rounded-full border-4 bg-black shadow-lg select-none",
                    draggingCrop
                      ? "cursor-grabbing"
                      : editorSize
                        ? "cursor-grab"
                        : "cursor-wait",
                  )}
                  aria-label={m.avatar.dragHint}
                >
                  {editorUrl && (
                    // Private local object URLs must not pass through the Next image optimizer.
                    // eslint-disable-next-line @next/next/no-img-element
                    <img
                      src={editorUrl}
                      alt=""
                      draggable={false}
                      onLoad={(event) =>
                        setEditorSize({
                          width: event.currentTarget.naturalWidth,
                          height: event.currentTarget.naturalHeight,
                        })
                      }
                      style={editorImageStyle}
                      className="pointer-events-none absolute max-w-none -translate-x-1/2 -translate-y-1/2"
                    />
                  )}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-0 rounded-full ring-2 ring-white/80 ring-inset"
                  />
                </div>
              </div>
              <p className="text-muted mt-3 text-center text-sm font-semibold">
                {m.avatar.dragHint}
              </p>

              <div className="mt-6 grid gap-4">
                <label className="grid gap-2 text-sm font-bold">
                  <span className="flex items-center justify-between gap-3">
                    <span className="inline-flex items-center gap-2">
                      <ZoomIn
                        aria-hidden="true"
                        className="text-brand size-4"
                      />
                      {m.avatar.zoomLabel}
                    </span>
                    <span className="text-muted tabular-nums">
                      {Math.round(crop.zoom * 100)}%
                    </span>
                  </span>
                  <input
                    type="range"
                    min="1"
                    max="3"
                    step="0.01"
                    value={crop.zoom}
                    onChange={(event) =>
                      setCrop((current) => ({
                        ...current,
                        zoom: Number(event.target.value),
                      }))
                    }
                    className="accent-brand w-full"
                  />
                </label>
                <div className="grid gap-4 sm:grid-cols-2">
                  <label className="grid gap-2 text-sm font-bold">
                    {m.avatar.horizontalPosition}
                    <input
                      type="range"
                      min="-100"
                      max="100"
                      value={crop.positionX}
                      disabled={maxOffsetX === 0}
                      onChange={(event) =>
                        setCrop((current) => ({
                          ...current,
                          positionX: Number(event.target.value),
                        }))
                      }
                      className="accent-brand w-full disabled:opacity-35"
                    />
                  </label>
                  <label className="grid gap-2 text-sm font-bold">
                    {m.avatar.verticalPosition}
                    <input
                      type="range"
                      min="-100"
                      max="100"
                      value={crop.positionY}
                      disabled={maxOffsetY === 0}
                      onChange={(event) =>
                        setCrop((current) => ({
                          ...current,
                          positionY: Number(event.target.value),
                        }))
                      }
                      className="accent-brand w-full disabled:opacity-35"
                    />
                  </label>
                </div>
              </div>

              <div className="mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-between">
                <button
                  type="button"
                  onClick={() => setCrop(DEFAULT_CROP)}
                  disabled={busy}
                  className="text-muted hover:bg-surface-strong focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold focus-visible:outline-3 disabled:opacity-50"
                >
                  <RotateCcw aria-hidden="true" className="size-4" />
                  {m.avatar.resetCrop}
                </button>
                <div className="flex flex-col-reverse gap-2 sm:flex-row">
                  <button
                    type="button"
                    onClick={clearEditor}
                    disabled={busy}
                    className="border-line hover:bg-surface-strong focus-visible:outline-brand inline-flex min-h-11 items-center justify-center rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:opacity-50"
                  >
                    {m.common.actions.cancel}
                  </button>
                  <button
                    type="button"
                    onClick={() => void saveCrop()}
                    disabled={busy || !editorSize}
                    className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 disabled:cursor-wait disabled:opacity-60"
                  >
                    <Check aria-hidden="true" className="size-4" />
                    {busy ? m.avatar.uploading : m.avatar.saveCrop}
                  </button>
                </div>
              </div>
            </Dialog.Popup>
          </Dialog.Viewport>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
