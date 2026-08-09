export const AVATAR_CHANGED_EVENT = "boardgame-taste:avatar-changed";

export function notifyAvatarChanged(url: string | null) {
  window.dispatchEvent(
    new CustomEvent<string | null>(AVATAR_CHANGED_EVENT, { detail: url }),
  );
}
