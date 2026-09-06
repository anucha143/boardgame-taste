"use client";

import { Dialog } from "@base-ui/react/dialog";
import { Check, Copy, Download, LoaderCircle, Share2, X } from "lucide-react";
import { useEffect, useState } from "react";
import { getMessages, type Locale } from "@/i18n";
import { trackProductEvent } from "@/lib/product-events.client";
import { useDemoStore } from "@/modules/demo/store";
import { useCatalogGames } from "@/modules/catalog/use-catalog-games";
import {
  inviteCopy,
  renderInviteCard,
  type InviteCard,
  type InviteKind,
} from "@/modules/profiles/invite-card";
import type { PublicProfileProjection } from "@/modules/profiles/privacy";

export function ShareProfile({
  locale,
  url,
  profile,
}: {
  locale: Locale;
  url: string;
  profile: PublicProfileProjection;
}) {
  const m = getMessages(locale);
  const store = useDemoStore();
  const [open, setOpen] = useState(false);
  const [kind, setKind] = useState<InviteKind>("favorite");
  const [copied, setCopied] = useState(false);
  const [downloadError, setDownloadError] = useState("");
  const [preview, setPreview] = useState<{
    key: string;
    src: string;
    blob: Blob;
  } | null>(null);
  const own =
    store.authenticated && store.profile.username === profile.username;
  const publicFavorites = profile.games.filter((game) =>
    game.statuses?.includes("favorite"),
  );
  const ids = own
    ? store.library
        .filter((entry) => entry.statuses.includes(kind))
        .sort((a, b) => Number(Boolean(b.pinned)) - Number(Boolean(a.pinned)))
        .slice(0, 6)
        .map((entry) => entry.gameId)
    : publicFavorites.slice(0, 6).map((game) => game.bggId);
  const games = useCatalogGames(open ? ids : []);
  const card: InviteCard = {
    kind: own ? kind : "favorite",
    displayName: profile.displayName,
    username: profile.username,
    avatarUrl: profile.avatarUrl,
    url,
    privateProfile: profile.visibility === "private",
    games: ids.map((id) => {
      const game = games.get(id);
      const visible = profile.games.find((item) => item.bggId === id);
      return {
        bggId: id,
        title: game?.title ?? visible?.title ?? "Game #" + id,
        hasCover: Boolean(
          game?.imageUrl || game?.thumbnailUrl || visible?.thumbnailUrl,
        ),
      };
    }),
  };
  const cardKey = JSON.stringify(card);
  useEffect(() => {
    if (!open || !ids.length) return;
    let active = true;
    let objectUrl: string | undefined;
    const timer = window.setTimeout(() => {
      void renderInviteCard(JSON.parse(cardKey) as InviteCard)
        .then((blob) => {
          if (!active) return;
          objectUrl = URL.createObjectURL(blob);
          setPreview({ key: cardKey, src: objectUrl, blob });
          setDownloadError("");
        })
        .catch(() => {
          if (active)
            setDownloadError(
              "We could not create the card. Close this window and try again.",
            );
        });
    }, 200);
    return () => {
      active = false;
      clearTimeout(timer);
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [open, cardKey, ids.length]);
  const ready = preview?.key === cardKey ? preview : null;
  function trackShare(method: "copy" | "native" | "png") {
    if (store.dataMode === "supabase" && store.authenticated)
      trackProductEvent("profile_shared", { method });
  }
  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      trackShare("copy");
      setCopied(true);
    } catch {
      setDownloadError(
        "Copying is unavailable. Select and copy the profile link below.",
      );
    }
  }
  async function nativeShare() {
    try {
      if (navigator.share) {
        await navigator.share({
          title: profile.displayName,
          text: inviteCopy[card.kind].invitation,
          url,
        });
        trackShare("native");
      } else await copy();
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError"))
        setDownloadError(
          "Sharing is unavailable. Download your card or copy the link.",
        );
    }
  }
  function download() {
    if (!ready) return;
    const link = document.createElement("a");
    link.href = URL.createObjectURL(ready.blob);
    link.download =
      profile.username +
      "-" +
      (card.kind === "favorite" ? "favorite-games" : "games-i-can-bring") +
      ".png";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(link.href), 60000);
    trackShare("png");
  }
  return (
    <Dialog.Root
      open={open}
      onOpenChange={(value) => {
        setOpen(value);
        setPreview(null);
        setCopied(false);
        setDownloadError("");
      }}
    >
      <Dialog.Trigger className="bg-brand hover:bg-brand-hover focus-visible:outline-brand inline-flex min-h-11 items-center gap-2 rounded-xl px-4 text-sm font-bold text-white focus-visible:outline-3">
        <Share2 aria-hidden="true" className="size-4" />
        {m.profile.share}
      </Dialog.Trigger>
      <Dialog.Portal>
        <Dialog.Backdrop className="bg-ink/45 fixed inset-0 z-50 backdrop-blur-[2px]" />
        <Dialog.Viewport className="fixed inset-0 z-50 grid place-items-center overflow-y-auto p-4">
          <Dialog.Popup className="border-line bg-surface shadow-card relative my-auto max-h-[calc(100dvh-2rem)] w-full max-w-xl overflow-y-auto rounded-3xl border p-5 outline-none sm:p-6">
            <Dialog.Close
              className="text-muted focus-visible:outline-brand absolute top-3 right-3 grid size-11 place-items-center rounded-xl focus-visible:outline-3"
              aria-label={m.common.accessibility.closeDialog}
            >
              <X aria-hidden="true" className="size-5" />
            </Dialog.Close>
            <Dialog.Title className="pr-10 text-2xl font-black">
              Invite your next game group
            </Dialog.Title>
            <Dialog.Description className="text-muted mt-2 text-sm leading-6">
              Share the games you love or the games you can bring. Post your
              card in your community and plan a game night together.
            </Dialog.Description>
            {own && (
              <div
                className="bg-canvas mt-4 grid grid-cols-2 gap-2 rounded-xl p-1"
                role="group"
                aria-label="Card collection"
              >
                {(["favorite", "owned"] as const).map((value) => (
                  <button
                    key={value}
                    type="button"
                    aria-pressed={kind === value}
                    onClick={() => {
                      if (value === kind) return;
                      setKind(value);
                      setPreview(null);
                      setDownloadError("");
                    }}
                    className={
                      "min-h-11 rounded-lg px-3 text-sm font-bold " +
                      (kind === value ? "bg-brand text-white" : "text-muted")
                    }
                  >
                    {inviteCopy[value].label}
                  </button>
                ))}
              </div>
            )}
            {ids.length === 0 ? (
              <p role="status" className="text-muted py-12 text-center">
                {own
                  ? "Add " +
                    (kind === "favorite" ? "favorite" : "owned") +
                    " games in Saved games to create this card."
                  : "No favorite games are shared on this profile yet."}
              </p>
            ) : ready ? (
              // This is the exact PNG that will be downloaded.
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={ready.src}
                alt={
                  inviteCopy[card.kind].label +
                  ": " +
                  card.games.map((game) => game.title).join(", ")
                }
                className="border-line mx-auto mt-4 w-full max-w-72 rounded-xl border shadow-sm"
              />
            ) : (
              <p
                role="status"
                className="text-muted flex items-center justify-center gap-2 py-16"
              >
                <LoaderCircle className="size-5 animate-spin" />
                Preparing your game-night card…
              </p>
            )}
            <p className="text-muted mt-3 text-xs leading-5">
              Up to 6 games appear on each card. Only the games in this preview
              are included.{" "}
              {card.privateProfile
                ? "Your profile is private, so this image has no profile link or QR code."
                : "Scan the QR to visit the profile and discover shared interests."}
            </p>
            <button
              type="button"
              disabled={!ready || !ids.length}
              onClick={download}
              className="bg-brand focus-visible:outline-brand mt-4 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl px-4 font-bold text-white disabled:opacity-50"
            >
              <Download className="size-4" aria-hidden="true" />
              {inviteCopy[card.kind].download} (PNG)
            </button>
            {!card.privateProfile && (
              <>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => void copy()}
                    className="border-line inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border px-3 text-sm font-bold"
                  >
                    {copied ? (
                      <Check className="size-4" />
                    ) : (
                      <Copy className="size-4" />
                    )}
                    {copied ? m.profile.linkCopied : m.profile.copyLink}
                  </button>
                  <button
                    type="button"
                    onClick={() => void nativeShare()}
                    className="border-line min-h-11 rounded-xl border px-3 text-sm font-bold"
                  >
                    {m.profile.nativeShare}
                  </button>
                </div>
                <p className="text-muted mt-3 text-center text-xs break-all">
                  {url}
                </p>
              </>
            )}
            {downloadError && (
              <p role="alert" className="text-danger mt-3 text-sm">
                {downloadError}
              </p>
            )}
          </Dialog.Popup>
        </Dialog.Viewport>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
