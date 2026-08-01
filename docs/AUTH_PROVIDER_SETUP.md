# Password and connected-account setup

BoardgameTaste keeps password authentication and the existing email-link flow
available together. Passwords are sent to Supabase Auth over HTTPS and are
never stored or logged by the application. The application enforces at least
8 characters with one uppercase letter, one lowercase letter, and one number.

## Supabase Auth settings

The owner must enable these settings in the Supabase Auth dashboard; this
change does not modify an external project automatically:

- Email/password sign-in and sign-up.
- Google, Facebook, and Twitter provider sign-in. The product labels the
  Twitter provider as **X** in the UI because Supabase uses the provider name
  `twitter` for that integration.
- Redirect URLs for every deployed alias that is intentionally supported:
  `https://boardgame-taste.vercel.app/en/auth/callback` and
  `https://meeple-mate.vercel.app/en/auth/callback`, plus the local callback
  during development.

For automatic sign-in immediately after password registration, Supabase must
return a session from `signUp` (normally this means email confirmation is
disabled). If confirmation remains enabled, the application safely falls back
to a confirmation-link screen and uses the normal email callback; this is a
provider setting, not a reason to expose a password or bypass verification.

OAuth client IDs, client secrets, SMTP credentials, and Supabase service keys
belong only in the provider dashboard or approved secret manager. Do not add
them to this repository, browser variables, screenshots, or logs.

## Callback behavior

- Password sign-in and password sign-up with an immediate session use the
  locale-scoped callback with a short-lived session cookie and then apply the
  existing MFA/onboarding routing.
- Password sign-up with email confirmation uses the regular code callback.
- OAuth providers use the same callback and then route new accounts to
  onboarding.
- Existing magic-link sign-in and account-creation behavior remains available
  under the Email link method.
