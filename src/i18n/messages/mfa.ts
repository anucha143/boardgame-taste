import type { Locale } from "../config";

// Scoped to the screens that use these messages to avoid duplicating them in every static client.
const en = {
  title: "Two-factor authentication",
  description:
    "Protect your account with a six-digit code from an authenticator app after email sign-in.",
  notEnabled:
    "Two-factor authentication is off. Set it up with Google Authenticator, Microsoft Authenticator, 1Password, Authy, or another TOTP app.",
  authenticator: "Authenticator app",
  verified: "Verified and active",
  setUp: "Set up two-factor authentication",
  addAnother: "Add another authenticator",
  scanTitle: "Scan this QR code",
  scanDescription:
    "Open your authenticator app, add an account, then enter the six-digit code it shows.",
  qrAlt: "QR code for adding BoardgameTaste to an authenticator app",
  manualKey: "Can’t scan it? Enter this setup key manually:",
  codeLabel: "Six-digit authentication code",
  enable: "Verify and enable",
  enabled: "Two-factor authentication is now active.",
  remove: "Remove",
  removed: "Authenticator removed.",
  recoveryTitle: "Keep a recovery path",
  recoveryDescription:
    "BoardgameTaste does not issue backup codes yet. Add a second authenticator on another trusted device before removing your primary one. If you lose every authenticator, contact support from your account email.",
  challengeTitle: "Complete two-factor sign-in",
  challengeDescription:
    "Enter the current six-digit code from your authenticator app to continue.",
  verify: "Verify and continue",
  verifying: "Verifying…",
  noFactor:
    "No verified authenticator is available. Sign out and contact support from your account email.",
  loadError:
    "Two-factor authentication settings are unavailable right now. Try again.",
  enrollError:
    "A new authenticator could not be started. Refresh the page and try again.",
  removeError:
    "The authenticator could not be removed. Verify your current code and try again.",
  codeInvalid:
    "That code could not be verified. Wait for a fresh code and try again.",
} as const;
const catalogs: Record<Locale, typeof en> = { en };
export function getMfaMessages(locale: Locale) {
  return catalogs[locale];
}
