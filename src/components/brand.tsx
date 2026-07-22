import Link from "next/link";

import { localizedPath, type Locale } from "@/i18n";
import { cn } from "@/lib/utils";

export function Brand({
  locale,
  compact = false,
  className,
}: {
  locale: Locale;
  compact?: boolean;
  className?: string;
}) {
  return (
    <Link
      href={localizedPath(locale)}
      className={cn(
        "group text-ink focus-visible:outline-brand inline-flex min-h-11 items-center gap-2.5 rounded-xl focus-visible:outline-3 focus-visible:outline-offset-3",
        className,
      )}
      aria-label="BoardgameTaste"
    >
      <span className="bg-ink text-canvas grid size-9 place-items-center rounded-xl transition-transform duration-150 group-hover:-rotate-3 motion-reduce:transform-none">
        <svg
          aria-hidden="true"
          viewBox="0 0 32 32"
          className="size-6"
          fill="none"
        >
          <circle cx="16" cy="7" r="4" fill="currentColor" />
          <path
            d="M10.5 13.2c1.5-1.4 3.3-2.2 5.5-2.2s4 .8 5.5 2.2l3.7 3.7c.8.8.8 2 0 2.8-.7.7-1.9.8-2.7.1l-2-1.7V25a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2v-6.9l-2 1.7c-.8.7-2 .6-2.7-.1a2 2 0 0 1 0-2.8l3.7-3.7Z"
            fill="currentColor"
          />
        </svg>
      </span>
      {!compact && (
        <span className="hidden text-[1.08rem] font-bold tracking-[-0.02em] min-[400px]:inline">
          BoardgameTaste
        </span>
      )}
    </Link>
  );
}
