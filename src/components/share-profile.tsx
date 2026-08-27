"use client";

import { Dialog } from "@base-ui/react/dialog";
import {
  Check,
  Copy,
  Download,
  LoaderCircle,
  QrCode,
  Share2,
  X,
} from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

import { getMessages, type Locale } from "@/i18n";
import { edgeApiFetch } from "@/lib/edge-api.client";
import { trackProductEvent } from "@/lib/product-events.client";
import { useDemoStore } from "@/modules/demo/store";

export function ShareProfile({
  locale,
  url,
  title,
  username,
}: {
  locale: Locale;
  url: string;
  title: string;
  username: string;
}) {
  const m = getMessages(locale);
  const store = useDemoStore();
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState("");

  function trackShare(method: "copy" | "native" | "png") {
    if (store.dataMode === "supabase" && store.authenticated) {
      trackProductEvent("profile_shared", { method });
    }
  }

  useEffect(() => {
    let cancelled = false;
    void QRCode.toDataURL(url, {
      width: 360,
      margin: 2,
      color: { dark: "#17231e", light: "#fffefa" },
      errorCorrectionLevel: "M",
    }).then((value) => {
      if (!cancelled) setQrDataUrl(value);
    });
    return () => {
      cancelled = true;
    };
  }, [url]);

  async function copy() {
    await navigator.clipboard.writeText(url);
    trackShare("copy");
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  }

  async function nativeShare() {
    if (navigator.share) {
      await navigator.share({ title, url });
      trackShare("native");
    } else {
      await copy();
    }
  }

  async function downloadPng() {
    setDownloading(true);
    setDownloadError("");
    try {
      const cardUrl = `/api/profiles/${encodeURIComponent(username)}/share-card`;
      let response = await fetch(cardUrl, { cache: "no-store" });
      const isOwner =
        store.authenticated &&
        store.profile.username === username.toLowerCase();
      if (response.status === 202 && isOwner) {
        const queued = await edgeApiFetch(cardUrl, { method: "POST" });
        if (!queued.ok) throw new Error("generation failed");
        for (
          let attempt = 0;
          attempt < 5 && response.status === 202;
          attempt += 1
        ) {
          await new Promise((resolve) => window.setTimeout(resolve, 750));
          response = await fetch(cardUrl, { cache: "no-store" });
        }
      }
      const blob = response.ok
        ? await response.blob()
        : response.status === 202 && qrDataUrl
          ? await createFallbackProfileCard({
              title,
              username,
              url,
              qrDataUrl,
            })
          : null;
      if (!blob) throw new Error("download failed");
      const objectUrl = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = objectUrl;
      link.download = `${username}-boardgametaste.png`;
      document.body.append(link);
      link.click();
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(objectUrl), 0);
      trackShare("png");
    } catch {
      setDownloadError(m.profile.downloadCardError);
    } finally {
      setDownloading(false);
    }
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2">
        <Share2 aria-hidden="true" className="size-4" />
        {m.profile.share}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="bg-ink/45 fixed inset-0 z-50 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <Dialog.Popup className="border-line bg-surface shadow-card relative w-full max-w-lg rounded-3xl border p-6 transition-[transform,opacity] outline-none data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Dialog.Close
              className="text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-brand absolute top-3 right-3 grid size-11 place-items-center rounded-xl focus-visible:outline-3"
              aria-label={m.common.accessibility.closeDialog}
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
            <span className="bg-brand-soft text-brand grid size-11 place-items-center rounded-2xl">
              <QrCode aria-hidden="true" className="size-5" />
            </span>
            <Dialog.Title className="mt-5 pr-10 text-2xl font-black tracking-[-0.035em]">
              {m.profile.firstShareTitle}
            </Dialog.Title>
            <Dialog.Description className="text-muted mt-2 leading-7 text-pretty">
              {m.profile.firstShareDescription}
            </Dialog.Description>
            {qrDataUrl && (
              <div className="border-line mx-auto mt-5 w-fit rounded-2xl border bg-white p-3">
                <Image
                  src={qrDataUrl}
                  alt=""
                  width={190}
                  height={190}
                  unoptimized
                />
              </div>
            )}
            <p className="bg-surface-strong text-muted mt-4 rounded-xl px-3 py-2 text-center text-xs font-semibold break-all">
              {url}
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <button
                type="button"
                onClick={() => void copy()}
                className="border-line hover:bg-surface-strong focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3"
              >
                {copied ? (
                  <Check aria-hidden="true" className="text-brand size-4" />
                ) : (
                  <Copy aria-hidden="true" className="size-4" />
                )}
                {copied ? m.profile.linkCopied : m.profile.copyLink}
              </button>
              <button
                type="button"
                onClick={() => void nativeShare()}
                className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
              >
                <Share2 aria-hidden="true" className="size-4" />
                {m.profile.nativeShare}
              </button>
              <button
                type="button"
                disabled={downloading}
                onClick={() => void downloadPng()}
                className="border-line hover:border-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-4 font-bold focus-visible:outline-3 disabled:cursor-wait disabled:opacity-60 sm:col-span-2"
              >
                {downloading ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="size-4 animate-spin motion-reduce:animate-none"
                  />
                ) : (
                  <Download aria-hidden="true" className="size-4" />
                )}
                {downloading ? m.profile.preparingCard : m.profile.downloadCard}
              </button>
            </div>
            {downloadError && (
              <p
                role="alert"
                className="bg-danger-soft text-danger mt-3 rounded-xl px-3 py-2 text-sm font-semibold"
              >
                {downloadError}
              </p>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

async function createFallbackProfileCard({
  title,
  username,
  url,
  qrDataUrl,
}: {
  title: string;
  username: string;
  url: string;
  qrDataUrl: string;
}) {
  const canvas = document.createElement("canvas");
  canvas.width = 1080;
  canvas.height = 1350;
  const context = canvas.getContext("2d");
  if (!context) throw new Error("Canvas is unavailable");
  const gradient = context.createLinearGradient(0, 0, 1080, 1350);
  gradient.addColorStop(0, "#f9f6ef");
  gradient.addColorStop(0.6, "#fffefa");
  gradient.addColorStop(1, "#dcefe9");
  context.fillStyle = gradient;
  context.fillRect(0, 0, 1080, 1350);
  context.fillStyle = "#17231e";
  context.font = "900 46px Arial, sans-serif";
  context.fillText("BoardgameTaste", 72, 115);
  context.fillStyle = "#116f5c";
  context.font = "800 25px Arial, sans-serif";
  context.fillText("PLAYER PROFILE", 72, 180);
  context.fillStyle = "#17231e";
  context.font = "900 72px Arial, sans-serif";
  context.fillText(title.slice(0, 24), 72, 330);
  context.fillStyle = "#65736d";
  context.font = "700 38px Arial, sans-serif";
  context.fillText(`@${username}`, 72, 395);

  const qrImage = new window.Image();
  qrImage.src = qrDataUrl;
  await new Promise<void>((resolve, reject) => {
    qrImage.onload = () => resolve();
    qrImage.onerror = () => reject(new Error("QR image failed"));
  });
  context.fillStyle = "#ffffff";
  context.fillRect(285, 515, 510, 510);
  context.drawImage(qrImage, 315, 545, 450, 450);
  context.fillStyle = "#65736d";
  context.font = "600 24px Arial, sans-serif";
  context.textAlign = "center";
  context.fillText(url.slice(0, 72), 540, 1110);
  context.fillStyle = "#17231e";
  context.font = "800 28px Arial, sans-serif";
  context.fillText("Scan to view my board game taste", 540, 1180);

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => (blob ? resolve(blob) : reject(new Error("PNG failed"))),
      "image/png",
    );
  });
}
