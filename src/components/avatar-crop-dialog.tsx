"use client";

import { Dialog } from "@base-ui/react/dialog";
import { useEffect, useRef, useState } from "react";
import { avatarCrop } from "@/modules/profiles/avatar-crop";

export function AvatarCropDialog({
  file,
  onCancel,
  onSave,
}: {
  file: File;
  onCancel: () => void;
  onSave: (file: File) => Promise<void>;
}) {
  const image = useRef<HTMLImageElement>(null);
  const sourceUrl = useRef<string | null>(null);
  const viewport = useRef<HTMLDivElement>(null);
  const drag = useRef<{
    x: number;
    y: number;
    left: number;
    top: number;
  } | null>(null);
  const generation = useRef(0);
  const [dimensions, setDimensions] = useState({ width: 0, height: 0 });
  const [position, setPosition] = useState({ x: 0.5, y: 0.5 });
  const [zoom, setZoom] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  useEffect(() => {
    const url = URL.createObjectURL(file);
    sourceUrl.current = url;
    if (image.current) image.current.src = url;
    generation.current += 1;
    return () => {
      generation.current += 1;
      sourceUrl.current = null;
      URL.revokeObjectURL(url);
    };
  }, [file]);
  const crop = avatarCrop(
    dimensions.width,
    dimensions.height,
    zoom,
    position.x,
    position.y,
  );
  const clamp = (value: number) => Math.max(0, Math.min(1, value));
  async function save() {
    if (!image.current || !crop.size) return;
    const savingGeneration = generation.current;
    setBusy(true);
    setError("");
    try {
      const canvas = document.createElement("canvas");
      canvas.width = canvas.height = 512;
      const context = canvas.getContext("2d");
      if (!context) throw new Error("Image unavailable");
      context.drawImage(
        image.current,
        crop.left,
        crop.top,
        crop.size,
        crop.size,
        0,
        0,
        512,
        512,
      );
      const blob = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(
          (value) =>
            value ? resolve(value) : reject(new Error("Image unavailable")),
          "image/webp",
          0.9,
        ),
      );
      if (savingGeneration === generation.current)
        await onSave(new File([blob], "avatar.webp", { type: "image/webp" }));
    } catch {
      if (savingGeneration !== generation.current) return;
      setError("We could not prepare this photo. Try another image.");
      setBusy(false);
    }
  }
  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !busy) onCancel();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop className="bg-ink/60 fixed inset-0 z-50" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <Dialog.Popup className="bg-surface border-line max-h-[calc(100dvh-2rem)] w-full max-w-md overflow-y-auto rounded-3xl border p-6 shadow-xl outline-none">
            <Dialog.Title className="text-2xl font-black">
              Adjust your photo
            </Dialog.Title>
            <Dialog.Description className="text-muted mt-2 text-sm leading-6">
              Drag to reposition and zoom to frame your face. Use arrow keys to
              move the photo.
            </Dialog.Description>
            <div
              ref={viewport}
              tabIndex={0}
              role="group"
              aria-label="Photo position"
              className="bg-ink focus-visible:outline-brand relative mx-auto mt-5 aspect-square w-full max-w-72 touch-none overflow-hidden rounded-full outline-offset-4 focus-visible:outline-3"
              onKeyDown={(event) => {
                if (!event.key.startsWith("Arrow") || busy) return;
                event.preventDefault();
                setPosition((p) => ({
                  x: clamp(
                    p.x +
                      (event.key === "ArrowRight"
                        ? 0.02
                        : event.key === "ArrowLeft"
                          ? -0.02
                          : 0),
                  ),
                  y: clamp(
                    p.y +
                      (event.key === "ArrowDown"
                        ? 0.02
                        : event.key === "ArrowUp"
                          ? -0.02
                          : 0),
                  ),
                }));
              }}
              onPointerDown={(event) => {
                if (busy || !crop.size) return;
                event.currentTarget.setPointerCapture(event.pointerId);
                drag.current = {
                  x: event.clientX,
                  y: event.clientY,
                  left: position.x,
                  top: position.y,
                };
              }}
              onPointerMove={(event) => {
                if (!drag.current || !crop.size || busy) return;
                const scale = event.currentTarget.clientWidth / crop.size;
                setPosition({
                  x:
                    dimensions.width > crop.size
                      ? clamp(
                          drag.current.left -
                            (event.clientX - drag.current.x) /
                              scale /
                              (dimensions.width - crop.size),
                        )
                      : 0.5,
                  y:
                    dimensions.height > crop.size
                      ? clamp(
                          drag.current.top -
                            (event.clientY - drag.current.y) /
                              scale /
                              (dimensions.height - crop.size),
                        )
                      : 0.5,
                });
              }}
              onPointerUp={() => {
                drag.current = null;
              }}
              onPointerCancel={() => {
                drag.current = null;
              }}
              onLostPointerCapture={() => {
                drag.current = null;
              }}
            >
              {/* The original local photo is also the canvas source; CSS and export use the same crop. */}
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                ref={(node) => {
                  image.current = node;
                  // The dialog portal can mount after the file effect.
                  if (
                    node &&
                    sourceUrl.current &&
                    node.src !== sourceUrl.current
                  )
                    node.src = sourceUrl.current;
                }}
                alt="Your photo crop preview"
                draggable={false}
                onLoad={(event) =>
                  setDimensions({
                    width: event.currentTarget.naturalWidth,
                    height: event.currentTarget.naturalHeight,
                  })
                }
                onError={() =>
                  setError(
                    "This photo could not be opened. Choose a JPG, PNG, or WebP image.",
                  )
                }
                className="pointer-events-none absolute max-w-none select-none"
                style={
                  crop.size
                    ? {
                        width: `${(dimensions.width / crop.size) * 100}%`,
                        height: `${(dimensions.height / crop.size) * 100}%`,
                        left: `${(-crop.left / crop.size) * 100}%`,
                        top: `${(-crop.top / crop.size) * 100}%`,
                      }
                    : { visibility: "hidden" }
                }
              />
            </div>
            <label className="mt-5 grid gap-2 text-sm font-bold">
              Zoom
              <input
                aria-label="Zoom"
                className="accent-brand w-full"
                type="range"
                min="1"
                max="3"
                step="0.05"
                value={zoom}
                disabled={busy || !crop.size}
                onChange={(event) => setZoom(Number(event.target.value))}
              />
            </label>
            <button
              type="button"
              disabled={busy}
              onClick={() => {
                setZoom(1);
                setPosition({ x: 0.5, y: 0.5 });
              }}
              className="text-brand min-h-11 text-sm font-bold"
            >
              Reset position
            </button>
            {error && (
              <p role="alert" className="text-danger text-sm">
                {error}
              </p>
            )}
            <div className="mt-4 flex justify-end gap-3">
              <button
                type="button"
                disabled={busy}
                onClick={onCancel}
                className="border-line min-h-11 rounded-xl border px-4 font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy || !crop.size || Boolean(error)}
                onClick={() => void save()}
                className="bg-brand min-h-11 rounded-xl px-4 font-bold text-white disabled:opacity-50"
              >
                {busy ? "Saving photo…" : "Save photo"}
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
