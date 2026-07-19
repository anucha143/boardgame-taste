"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Check, Copy, QrCode, Share2, X } from "lucide-react";
import Image from "next/image";
import { useEffect, useState } from "react";
import QRCode from "qrcode";

import { getMessages, type Locale } from "@/i18n";
import { trackProductEvent } from "@/lib/product-events.client";

export function ShareProfile({
  locale,
  url,
  title,
}: {
  locale: Locale;
  url: string;
  title: string;
}) {
  const m = getMessages(locale);
  const [copied, setCopied] = useState(false);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);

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
    trackProductEvent("profile_shared", { method: "copy" });
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  }

  async function nativeShare() {
    if (navigator.share) {
      await navigator.share({ title, url });
      trackProductEvent("profile_shared", { method: "native" });
    } else {
      await copy();
    }
  }

  return (
    <Dialog.Root>
      <Dialog.Trigger className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-brand px-4 text-sm font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
        <Share2 aria-hidden="true" className="size-4" />
        {m.profile.share}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <Dialog.Popup className="relative w-full max-w-lg rounded-3xl border border-line bg-surface p-6 shadow-card outline-none transition-[transform,opacity] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <Dialog.Close className="absolute right-3 top-3 grid size-11 place-items-center rounded-xl text-muted hover:bg-surface-strong hover:text-ink focus-visible:outline-3 focus-visible:outline-brand" aria-label={m.common.accessibility.closeDialog}>
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
            <span className="grid size-11 place-items-center rounded-2xl bg-brand-soft text-brand">
              <QrCode aria-hidden="true" className="size-5" />
            </span>
            <Dialog.Title className="mt-5 pr-10 text-2xl font-black tracking-[-0.035em]">
              {m.profile.firstShareTitle}
            </Dialog.Title>
            <Dialog.Description className="mt-2 text-pretty leading-7 text-muted">
              {m.profile.firstShareDescription}
            </Dialog.Description>
            {qrDataUrl && (
              <div className="mx-auto mt-5 w-fit rounded-2xl border border-line bg-white p-3">
                <Image src={qrDataUrl} alt="" width={190} height={190} unoptimized />
              </div>
            )}
            <p className="mt-4 break-all rounded-xl bg-surface-strong px-3 py-2 text-center text-xs font-semibold text-muted">
              {url}
            </p>
            <div className="mt-5 grid gap-2 sm:grid-cols-2">
              <button type="button" onClick={() => void copy()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-line px-4 font-bold hover:bg-surface-strong focus-visible:outline-3 focus-visible:outline-brand">
                {copied ? <Check aria-hidden="true" className="size-4 text-brand" /> : <Copy aria-hidden="true" className="size-4" />}
                {copied ? m.profile.linkCopied : m.profile.copyLink}
              </button>
              <button type="button" onClick={() => void nativeShare()} className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-brand px-4 font-bold text-white hover:bg-brand-hover focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand">
                <Share2 aria-hidden="true" className="size-4" />
                {m.profile.nativeShare}
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
