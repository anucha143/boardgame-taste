import { ExternalLink } from "lucide-react";
import Image from "next/image";

import { getMessages, type Locale } from "@/i18n";

export function BggAttribution({
  locale,
  bggId,
  compact = false,
}: {
  locale: Locale;
  bggId?: number;
  compact?: boolean;
}) {
  const messages = getMessages(locale);
  const href = bggId
    ? `https://boardgamegeek.com/boardgame/${bggId}`
    : "https://boardgamegeek.com";
  return (
    <a
      href={href}
      target="_blank"
      rel="noreferrer"
      aria-label={messages.common.dataSource.openOnBgg}
      className="hover:bg-surface-strong focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-lg px-1 focus-visible:outline-3"
    >
      <Image
        src="/powered-by-bgg.svg"
        width={342}
        height={76}
        alt="Powered by BGG"
        className={compact ? "h-auto w-28" : "h-auto w-36"}
      />
      <ExternalLink aria-hidden="true" className="text-muted size-3.5" />
      <span className="sr-only">
        {messages.common.dataSource.openOnBgg}.{" "}
        {messages.common.accessibility.externalLink}
      </span>
    </a>
  );
}
