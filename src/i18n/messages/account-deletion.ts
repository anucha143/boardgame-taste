import type { Locale } from "../config";

// Load these only with the member deletion screen, not every public/auth shell.
const en = {
  deletionPendingTitle: "Account deletion in progress",
  deletionPendingDescription:
    "We are completing your account deletion. You cannot create another account with this email until it finishes.",
  deletionPendingDeadline: "Deletion is expected to finish after {date}.",
  deletionPendingPrivacy:
    "Your public profile is hidden. Restoring the account keeps the profile private until you choose to publish it again.",
  restoreAccount: "Restore my account",
  restoringAccount: "Restoring account…",
  restoreAccountError:
    "We could not restore this account. Deletion may already be in progress.",
  deletionStatusError:
    "We could not load the deletion status. Refresh the page or sign out and try again.",
  permanentPendingTitle: "We’re still deleting your account",
  permanentPendingDescription:
    "Your profile is no longer visible. We could not remove everything yet. Try again to finish.",
  retryPermanentDeletion: "Try again",
  permanentDeletionError:
    "Deletion is still pending. Please try again shortly.",
} as const;

const catalogs: Record<Locale, typeof en> = { en };

export function getAccountDeletionMessages(locale: Locale) {
  return catalogs[locale];
}
