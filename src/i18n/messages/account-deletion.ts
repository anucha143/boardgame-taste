import type { Locale } from "../config";

// Load these only with the member deletion screen, not every public/auth shell.
const en = {
  deletionPendingTitle: "Your account is scheduled for deletion",
  deletionPendingDescription:
    "This email still belongs to your existing account during the 30-day recovery window, so a second account cannot be created with it.",
  deletionPendingDeadline:
    "Your account is scheduled to be permanently deleted after {date}.",
  deletionPendingPrivacy:
    "Your public profile is hidden. Restoring the account keeps the profile private until you choose to publish it again.",
  restoreAccount: "Restore my account",
  restoringAccount: "Restoring account…",
  restoreAccountError:
    "We could not restore this account. The recovery window may have ended or deletion may already be processing.",
  deletionStatusError:
    "We could not load the deletion status. Refresh the page or sign out and try again.",
  permanentPendingTitle: "Permanent deletion is not finished yet",
  permanentPendingDescription:
    "Your account is hidden and cannot be restored. We could not finish removing it just now. Retry to complete deletion.",
  retryPermanentDeletion: "Retry permanent deletion",
  permanentDeletionError:
    "Deletion is still pending. Please try again shortly.",
} as const;

const catalogs: Record<Locale, typeof en> = { en };

export function getAccountDeletionMessages(locale: Locale) {
  return catalogs[locale];
}
