import type { Locale } from "../config";

// Scoped to the screens that use these messages to avoid duplicating them in every static client.
const en = {
  title: "Settings",
  account: "Account",
  blockedProfiles: "Blocked profiles",
  noBlockedProfiles: "You have not blocked any profiles.",
  profile: "Profile",
  preferences: "Preferences",
  privacy: "Privacy and visibility",
  data: "Your data",
  notifications: "Notifications",
  saveChanges: "Save changes",
  saved: "Settings saved.",
  unsavedTitle: "Discard unsaved changes?",
  unsavedDescription: "Your changes on this page have not been saved.",
  profileVisibility: "Whole profile",
  favoriteVisibility: "Favorite games",
  wantToPlayVisibility: "Want to play",
  interestsVisibility: "Play preferences and interests",
  playStylesVisibility: "Top 3 play styles",
  libraryVisibility: "Pinned, favorite, and want-to-play games",
  recentPlayVisibility: "Recent plays",
  privacyPreview: "Preview public profile",
  exportTitle: "Export your data",
  exportDescription:
    "Request a copy of the profile, games, and plays you created.",
  exportAction: "Request data export",
  exportRequested: "Your export request has been received.",
  dangerZone: "Danger zone",
  deleteAccountTitle: "Delete account",
  deleteAccountDescription:
    "Permanently delete your sign-in account, profile, games, plays, and uploaded images now. This cannot be undone. There is no 30-day recovery period.",
  deleteAccountAction: "Delete my account",
  deleteAccountConfirm: "Type {confirmation} to confirm account deletion.",
  reauthenticate: "Confirm your identity to continue.",
} as const;
const catalogs: Record<Locale, typeof en> = { en };
export function getSettingsMessages(locale: Locale) {
  return catalogs[locale];
}
