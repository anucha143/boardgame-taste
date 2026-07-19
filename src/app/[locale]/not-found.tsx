"use client";

import { SearchX } from "lucide-react";
import Link from "next/link";

import { getMessages, localizedPath, type Locale } from "@/i18n";

export default function NotFound() {
  const locale: Locale = "en";
  const m = getMessages(locale);

  return (
    <main id="main-content" className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="max-w-lg text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand">
          <SearchX aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-6 text-4xl font-black tracking-[-0.05em]">
          {m.notFound.title}
        </h1>
        <p className="mt-3 text-pretty leading-7 text-muted">
          {m.notFound.description}
        </p>
        <Link
          href={localizedPath(locale)}
          className="mt-7 inline-flex min-h-12 items-center rounded-2xl bg-brand px-5 font-bold text-white focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-brand"
        >
          {m.notFound.action}
        </Link>
      </div>
    </main>
  );
}
