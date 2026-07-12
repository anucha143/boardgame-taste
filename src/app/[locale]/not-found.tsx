import { SearchX } from "lucide-react";
import Link from "next/link";

export default function NotFound() {
  return (
    <main id="main-content" className="grid min-h-dvh place-items-center px-4 py-12">
      <div className="max-w-lg text-center">
        <span className="mx-auto grid size-14 place-items-center rounded-2xl bg-brand-soft text-brand">
          <SearchX aria-hidden="true" className="size-7" />
        </span>
        <h1 className="mt-6 text-4xl font-black tracking-[-0.05em]">Page not found</h1>
        <p className="mt-3 text-pretty leading-7 text-muted">
          The page may have moved, or the profile is not available to view.
        </p>
        <Link href={"/" as never} className="mt-7 inline-flex min-h-12 items-center rounded-2xl bg-brand px-5 font-bold text-white">
          Go home
        </Link>
      </div>
    </main>
  );
}
