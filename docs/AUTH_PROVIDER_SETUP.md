# Authentication provider setup

BoardgameTaste supports email plus password and optional connected-account sign-in
through Google, Facebook, and X. Passwords are sent to Supabase Auth over HTTPS
and are never stored or logged by the application. The application enforces at
least 8 characters with one uppercase letter, one lowercase letter, and one
number.

## Supabase Auth settings

The owner must enable email/password sign-in and sign-up in the Supabase Auth
dashboard. This repository does not change an external project automatically.

## Connected-account providers

The sign-in and sign-up pages show Google, Facebook, and X as optional methods.
The application sends X to Supabase's `x` provider for the X / Twitter OAuth 2.0
flow. The legacy `twitter` provider is not used. The owner must
enable each provider in Supabase Auth and configure its provider credentials,
provider callback URL, and Auth redirect allowlist before users can use it. In
the provider dashboard, use the Supabase callback URL shown for this project
(it normally ends in `/auth/v1/callback`). In Supabase Auth URL Configuration,
allow this application callback URL:

`https://boardgame-taste.vercel.app/en/auth/callback`

Cloudflare Workers account subdomain `anucha143` ถูกสร้างหลัง owner อนุมัติเมื่อ
2026-08-21 และ staging callback ที่ต้องคงไว้คู่กับ Vercel คือ:

`https://boardgametaste.anucha143.workers.dev/en/auth/callback`

Hosted Supabase allowlist ถูก append และอ่านกลับมายืนยันแล้วเมื่อ 2026-08-21;
production `site_url` ยังคงเป็น Vercel และ callback เดิมทั้งหมดไม่ถูกลบ

Phase 5b ใช้ Supabase Preview แยกต่างหากกับ isolated Worker และ allowlist เฉพาะ
staging callback นี้:

`https://boardgametaste-free.anucha143.workers.dev/en/auth/callback`

Preview `site_url` ชี้ไปที่ isolated Worker เท่านั้น และต้องไม่คัดลอกค่านี้ไปทับ
production Supabase URL configuration. Hosted gate เมื่อ 2026-08-25 ไม่ได้แก้
production callback, DNS หรือ custom domain

เก็บ Vercel callback เดิมไว้ตลอดช่วง staging/rollback และตั้ง
`NEXT_PUBLIC_SITE_URL` ของแต่ละ deployment ให้เป็น origin ของ deployment นั้น ห้าม
ใส่ placeholder ลง Supabase allowlist หรือ Wrangler secret จริง

Add the compatibility alias callback too if users can start login there. Never
put provider secrets in this repository or browser environment variables. If a
provider is disabled or misconfigured, the app returns a generic recovery
message instead of exposing Supabase's raw error.

The application performs a short, read-only provider availability check before
redirecting. This prevents Supabase's raw `Unsupported provider` JSON page from
being shown when a provider is still disabled; it does not enable a provider or
replace the required provider credentials.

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
the browser. The confirmation screen asks Supabase Auth directly to resend with
the configured locale callback; Supabase's rate limits still apply. A working
SMTP configuration is required for delivery, and resend cannot repair a
disabled or misconfigured mailer.

The Email link endpoint remains in the repository for backward-compatible
callbacks and recovery, but it is not exposed as a runtime login option. The
sign-in and sign-up pages show the password form plus the optional connected
account buttons.

## Callback behavior

- Password sign-in and password sign-up with an immediate session use the
  locale-scoped callback with a short-lived session cookie and then apply the
  existing MFA/onboarding routing.
- Password sign-up with email confirmation uses the regular code callback.

Keep Supabase service keys, SMTP credentials, and any provider secrets only in
the approved secret manager or provider dashboard. Do not add them to this
repository, browser variables, screenshots, or logs.
