"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { Trash2 } from "lucide-react";

import { getMessages, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";

export function DeletePlayDialog({
  locale,
  playId,
  gameTitle,
}: {
  locale: Locale;
  playId: string;
  gameTitle: string;
}) {
  const m = getMessages(locale);
  const { deletePlay } = useDemoStore();

  return (
    <AlertDialog.Root>
      <AlertDialog.Trigger className="inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold text-danger hover:bg-danger-soft focus-visible:outline-3 focus-visible:outline-brand">
        <Trash2 aria-hidden="true" className="size-4" />
        {m.common.actions.delete}
      </AlertDialog.Trigger>
      <AlertDialog.Portal>
        <AlertDialog.Backdrop className="fixed inset-0 z-50 bg-ink/45 backdrop-blur-[2px] transition-opacity data-ending-style:opacity-0 data-starting-style:opacity-0 motion-reduce:transition-none" />
        <AlertDialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <AlertDialog.Popup className="w-full max-w-md rounded-3xl border border-line bg-surface p-6 shadow-card outline-none transition-[transform,opacity] data-ending-style:scale-95 data-ending-style:opacity-0 data-starting-style:scale-95 data-starting-style:opacity-0 motion-reduce:transition-none">
            <span className="grid size-11 place-items-center rounded-2xl bg-danger-soft text-danger">
              <Trash2 aria-hidden="true" className="size-5" />
            </span>
            <AlertDialog.Title className="mt-5 text-2xl font-black tracking-[-0.035em]">
              {m.play.deleteTitle}
            </AlertDialog.Title>
            <AlertDialog.Description className="mt-2 text-pretty leading-7 text-muted">
              <strong className="text-ink">{gameTitle}</strong> · {m.play.deleteDescription}
            </AlertDialog.Description>
            <div className="mt-7 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <AlertDialog.Close
                autoFocus
                className="inline-flex min-h-11 items-center justify-center rounded-xl border border-line px-4 font-bold hover:bg-surface-strong focus-visible:outline-3 focus-visible:outline-brand"
              >
                {m.common.actions.cancel}
              </AlertDialog.Close>
              <AlertDialog.Close
                onClick={() => deletePlay(playId)}
                className="inline-flex min-h-11 items-center justify-center rounded-xl bg-danger px-4 font-bold text-white hover:opacity-90 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-danger"
              >
                {m.play.deleteConfirm}
              </AlertDialog.Close>
            </div>
          </AlertDialog.Popup>
        </AlertDialog.Viewport>
      </AlertDialog.Portal>
    </AlertDialog.Root>
  );
}
