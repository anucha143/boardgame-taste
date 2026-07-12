import { ExternalLink } from "lucide-react";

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
      className="inline-flex min-h-11 items-center gap-2 rounded-lg text-xs font-semibold text-muted underline decoration-line underline-offset-4 hover:text-ink focus-visible:outline-3 focus-visible:outline-brand"
    >
      {compact
        ? messages.common.dataSource.poweredByBgg
        : messages.common.dataSource.openOnBgg}
      <ExternalLink aria-hidden="true" className="size-3.5" />
      <span className="sr-only">
        {messages.common.accessibility.externalLink}
      </span>
    </a>
  );
}
