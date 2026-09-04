"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Settings, X } from "lucide-react";
import { useState } from "react";

import { PlayStylePicker } from "@/components/play-style-picker";
import { getMessages, type Locale } from "@/i18n";
import { useDemoStore } from "@/modules/demo/store";
import type { ProfilePlayStyle } from "@/modules/demo/types";
import {
  legacyPlayStyleFor,
  normalizeProfilePlayStyles,
} from "@/modules/profiles/play-styles";

export function ProfileQuickEdit({ locale }: { locale: Locale }) {
  const m = getMessages(locale);
  const { profile, updateProfile } = useDemoStore();
  const [open, setOpen] = useState(false);
  const [bio, setBio] = useState(profile.bio);
  const [playStyles, setPlayStyles] = useState<ProfilePlayStyle[]>(() =>
    normalizeProfilePlayStyles(profile),
  );
  const [showPlayStyles, setShowPlayStyles] = useState(
    profile.showPlayStyles ?? false,
  );

  function prepareEditor() {
    setBio(profile.bio);
    setPlayStyles(normalizeProfilePlayStyles(profile));
    setShowPlayStyles(profile.showPlayStyles ?? false);
  }

  function save() {
    updateProfile({
      bio: bio.trim(),
      playStyles,
      playStyle: legacyPlayStyleFor(playStyles),
      showPlayStyles,
    });
    setOpen(false);
  }

  return (
    <Dialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) prepareEditor();
        setOpen(nextOpen);
      }}
    >
      <Dialog.Trigger className="text-brand hover:bg-brand-soft focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-3 text-sm font-bold focus-visible:outline-3">
        <Settings aria-hidden="true" className="size-4" />
        {m.profile.edit}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="bg-ink/55 fixed inset-0 z-50 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <Dialog.Popup className="border-line bg-surface shadow-card max-h-[calc(100dvh-2rem)] w-full max-w-2xl overflow-y-auto rounded-3xl border p-5 outline-none sm:p-7">
            <div className="flex items-start justify-between gap-4">
              <div>
                <Dialog.Title className="text-2xl font-black tracking-[-0.035em]">
                  {m.profile.edit}
                </Dialog.Title>
                <Dialog.Description className="text-muted mt-1 leading-6">
                  {m.profile.editDescription}
                </Dialog.Description>
              </div>
              <Dialog.Close
                aria-label={m.common.actions.close}
                className="text-muted hover:bg-surface-strong focus-visible:outline-brand grid size-11 shrink-0 place-items-center rounded-xl focus-visible:outline-3"
              >
                <X aria-hidden="true" className="size-5" />
              </Dialog.Close>
            </div>

            <label className="mt-6 grid gap-2 text-sm font-bold">
              {m.onboarding.bioLabel}
              <textarea
                value={bio}
                onChange={(event) => setBio(event.target.value)}
                maxLength={300}
                rows={4}
                className="border-strong bg-canvas focus:border-brand focus:ring-brand/18 resize-y rounded-xl border p-3 outline-none focus:ring-3"
              />
              <span className="text-muted text-right font-normal tabular-nums">
                {bio.length}/300
              </span>
            </label>

            <div className="mt-6">
              <PlayStylePicker
                locale={locale}
                value={playStyles}
                onChange={setPlayStyles}
              />
            </div>

            <label className="bg-canvas mt-5 flex cursor-pointer items-start gap-3 rounded-2xl p-4">
              <input
                type="checkbox"
                checked={showPlayStyles}
                onChange={(event) => setShowPlayStyles(event.target.checked)}
                className="accent-brand mt-1 size-4"
              />
              <span>
                <strong className="block">{m.profile.showPlayStyles}</strong>
                <span className="text-muted mt-1 block text-sm leading-6">
                  {m.legal.publicDataWarning}
                </span>
              </span>
            </label>

            <div className="mt-6 flex justify-end gap-3">
              <Dialog.Close className="border-line hover:bg-surface-strong focus-visible:outline-brand min-h-11 rounded-xl border px-4 font-bold focus-visible:outline-3">
                {m.common.actions.cancel}
              </Dialog.Close>
              <button
                type="button"
                onClick={save}
                className="bg-brand hover:bg-brand-strong focus-visible:outline-brand min-h-11 rounded-xl px-5 font-black text-white focus-visible:outline-3 focus-visible:outline-offset-2"
              >
                {m.profile.saveProfile}
              </button>
            </div>
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
