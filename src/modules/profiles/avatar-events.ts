export const AVATAR_CHANGED_EVENT = "boardgametaste:avatar-changed";

export function announceAvatarChanged(url: string | null) {
  window.dispatchEvent(
    new CustomEvent<string | null>(AVATAR_CHANGED_EVENT, { detail: url }),
  );
}
