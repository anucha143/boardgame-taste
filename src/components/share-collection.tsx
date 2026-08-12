"use client";

import { Check, Share2 } from "lucide-react";
import { useState } from "react";

import { getMessages, type Locale } from "@/i18n";

export function ShareCollection({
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

  async function share() {
    if (navigator.share) {
      await navigator.share({ title, url });
      return;
    }
    await navigator.clipboard.writeText(url);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 2400);
  }

  return (
    <button
      type="button"
      onClick={() => void share()}
      className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-4 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2"
    >
      {copied ? (
        <Check aria-hidden="true" className="size-4" />
      ) : (
        <Share2 aria-hidden="true" className="size-4" />
      )}
      {copied ? m.profile.collectionLinkCopied : m.profile.shareCollection}
    </button>
  );
}
