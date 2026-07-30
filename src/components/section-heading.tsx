import { ArrowRight } from "lucide-react";
import Link from "next/link";

export function SectionHeading({
  title,
  description,
  href,
  linkLabel,
}: {
  title: string;
  description?: string;
  href?: string;
  linkLabel?: string;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-4">
      <div className="min-w-0 flex-1">
        <h2 className="text-2xl font-black tracking-[-0.035em] sm:text-3xl">
          {title}
        </h2>
        {description && (
          <p className="mt-1 text-sm leading-6 text-muted">{description}</p>
        )}
      </div>
      {href && linkLabel && (
        <Link
          href={href as never}
          className="hidden min-h-11 shrink-0 items-center gap-2 rounded-xl px-3 text-sm font-bold text-brand hover:bg-brand-soft focus-visible:outline-3 focus-visible:outline-brand sm:inline-flex"
        >
          {linkLabel}
          <ArrowRight aria-hidden="true" className="size-4" />
        </Link>
      )}
    </div>
  );
}
