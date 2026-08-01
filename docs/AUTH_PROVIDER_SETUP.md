# Password-only authentication setup

BoardgameTaste exposes one account method in the product: email plus password.
Passwords are sent to Supabase Auth over HTTPS and are never stored or logged by
the application. The application enforces at least 8 characters with one
uppercase letter, one lowercase letter, and one number.

## Supabase Auth settings

The owner must enable email/password sign-in and sign-up in the Supabase Auth
dashboard. This repository does not change an external project automatically.

For automatic sign-in immediately after registration, Supabase must return a
session from `signUp`. In practice, that normally means email confirmation is
disabled for this project. If confirmation remains enabled, the application
shows a confirmation screen and continues through the normal email callback;
it does not bypass verification or expose a password. The confirmation screen
can request another message through `/api/auth/resend-confirmation`, subject to
the application rate limit.

If Supabase rejects signup or cannot send the confirmation email, the
application now shows a safe signup error instead of falsely claiming that a
confirmation message was sent. The provider error detail is never returned to
the browser. A working SMTP configuration is still required for delivery; the
resend button cannot repair a disabled or misconfigured Supabase mailer.

The Email link and connected-account endpoints remain in the repository only for
backward-compatible server callbacks and tests. They are not exposed as runtime
login options. The sign-in and sign-up pages show only the password form.

## Callback behavior

- Password sign-in and password sign-up with an immediate session use the
  locale-scoped callback with a short-lived session cookie and then apply the
  existing MFA/onboarding routing.
- Password sign-up with email confirmation uses the regular code callback.

Keep Supabase service keys, SMTP credentials, and any provider secrets only in
the approved secret manager or provider dashboard. Do not add them to this
repository, browser variables, screenshots, or logs.
