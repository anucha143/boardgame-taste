"use client";
import { Dialog } from "@base-ui/react/dialog";
import { useState } from "react";
import { catalogText } from "@/modules/catalog/catalog-text";
export function CategoryBrowser({
  options,
  selected,
  onChange,
}: {
  options: string[];
  selected: string | null;
  onChange: (value: string | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const matching = [...new Set(options)].filter((value) =>
    catalogText(value).toLowerCase().includes(query.trim().toLowerCase()),
  );
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger className="text-brand border-line min-h-11 rounded-full border px-4 text-sm font-bold">
        All available categories
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="bg-ink/45 fixed inset-0 z-50" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center p-4">
          <Dialog.Popup className="bg-surface border-line max-h-[85dvh] w-full max-w-lg overflow-y-auto rounded-3xl border p-5 outline-none">
            <div className="flex items-center justify-between gap-3">
              <Dialog.Title className="text-xl font-black">
                Find a category
              </Dialog.Title>
              <Dialog.Close
                className="min-h-11 px-3 font-bold"
                aria-label="Close categories"
              >
                Close
              </Dialog.Close>
            </div>
            <Dialog.Description className="text-muted mt-2 text-sm">
              Browse available category names. Results depend on the game
              details currently available.
            </Dialog.Description>
            <input
              type="search"
              aria-label="Search categories"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              className="border-line bg-canvas mt-4 min-h-11 w-full rounded-xl border px-3"
              placeholder="Search categories"
            />
            <div className="mt-3 flex flex-wrap gap-2">
              {matching.map((value) => (
                <button
                  type="button"
                  key={value}
                  aria-pressed={selected === value}
                  onClick={() => {
                    onChange(selected === value ? null : value);
                    setOpen(false);
                  }}
                  className={
                    "min-h-11 rounded-xl border px-3 text-sm font-bold " +
                    (selected === value
                      ? "bg-brand border-brand text-white"
                      : "border-line")
                  }
                >
                  {catalogText(value)}
                </button>
              ))}
            </div>
            {!matching.length && (
              <p role="status" className="text-muted mt-4">
                No matching category names.
              </p>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
