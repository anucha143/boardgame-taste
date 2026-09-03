import type { Locale } from "../config";

// Scoped to the screens that use these messages to avoid duplicating them in every static client.
const en = {
  description:
    "JPEG, PNG, or WebP · up to 12 MB. Large photos are optimized before upload, and embedded metadata is removed before saving.",
  upload: "Choose image",
  dropTitle: "Drop your profile image here",
  dropDescription: "or choose a JPEG, PNG, or WebP file",
  uploading: "Preparing your profile image…",
  uploadSuccess: "Profile image saved",
  remove: "Remove image",
  loadError: "Your profile image could not be loaded.",
  uploadError: "Your profile image could not be uploaded. Try another image.",
  removeError: "Your profile image could not be removed. Try again.",
  typeError: "Choose a JPEG, PNG, or WebP image.",
  sizeError: "Choose an image smaller than 12 MB.",
  preparationError:
    "This image could not be optimized for upload. Try a smaller JPEG, PNG, or WebP file.",
  rateLimited:
    "Too many profile images were uploaded recently. Wait a while and try again.",
  signInRequired: "Sign in before adding a profile image.",
} as const;
const catalogs: Record<Locale, typeof en> = { en };
export function getAvatarMessages(locale: Locale) {
  return catalogs[locale];
}
