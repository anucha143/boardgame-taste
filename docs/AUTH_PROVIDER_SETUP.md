# Authentication provider setup

BoardgameTaste supports email and password plus optional Google, Facebook, and
X sign-in. Passwords are sent to Supabase Auth over HTTPS and are never stored
or logged by the application. The application enforces at least 8 characters
with one uppercase letter, one lowercase letter, and one number.

The production Supabase project reference used below is
`zdmoirbonaweohfihgxh`. Never put provider secrets, SMTP passwords, service
keys, or Supabase account access tokens in this repository, screenshots, or
browser environment variables.

## Password sign-up and email confirmation

When Confirm email is enabled, password sign-up returns no session until the
email is verified. BoardgameTaste now handles both useful browser journeys:

- The confirmation callback creates the session and immediately routes the tab
  that opened the email to onboarding.
- The original sign-up tab checks for that shared browser session every 2.5
  seconds and again when the tab receives focus. It continues automatically as
  soon as confirmation is detected. A manual `I've confirmed my email` button
  is also available.

If the email is opened on another device, only the device that opened the email
can receive the new session. This is an intentional browser security boundary;
the original device cannot remotely inherit another device's cookies.

### Required Supabase URL configuration

In Supabase Dashboard, open **Authentication > URL Configuration** and set:

- Site URL: `https://boardgame-taste.vercel.app`
- Redirect URL:
  `https://boardgame-taste.vercel.app/en/auth/callback`

Keep localhost URLs only for local development. Do not run `supabase config
push` against production from the current local `supabase/config.toml`: that
file intentionally contains localhost values and does not contain the hosted
provider secrets.

### Recommended branded Confirm signup template

Open **Authentication > Email Templates > Confirm signup**. Use this subject:

```text
Confirm your BoardgameTaste account
```

Use this template. It sends the token hash to the application's server callback,
which verifies the token, writes the secure session cookies, and continues to
onboarding.

```html
<h2>Welcome to BoardgameTaste</h2>
<p>Confirm your email address to finish creating your player profile.</p>
<p>
  <a
    href="{{ .SiteURL }}/en/auth/callback?token_hash={{ .TokenHash }}&type=email&intent=sign-up"
  >
    Confirm my email
  </a>
</p>
<p>If you did not create this account, you can ignore this email.</p>
```

Save the template, create a fresh test account, and use only the newest message.
Previously issued confirmation links are not rewritten when the template is
changed.

### Why the sender still says `Supabase Auth`

The subject and body can be branded in the Email Templates page, but the sender
display name belongs to the SMTP configuration. Supabase's default SMTP is for
testing, is rate limited, and does not provide a production BoardgameTaste
sender identity. To change the visible sender to `BoardgameTaste`, configure a
custom SMTP provider and set:

- Sender name: `BoardgameTaste`
- Sender address: a verified address such as `no-reply@auth.your-domain.com`
- SMTP host, port, username, and password from that provider

In Supabase Dashboard, open **Project Settings > Authentication > SMTP
Settings**, enable custom SMTP, enter the values, and send a test signup. The
sending domain should have SPF, DKIM, and DMARC records. This step requires an
SMTP account and a verified sending domain; application code cannot safely
invent those credentials or prove domain ownership.

The hosted settings can also be changed through the Supabase Management API,
but only after the owner creates an account access token and supplies real SMTP
credentials. Prefer the Dashboard for the first setup so secrets never enter
shell history.

## Facebook login

The application and Supabase redirect already use the Facebook provider. A
Facebook page that says the feature is unavailable is controlled by the Meta
app, not by the BoardgameTaste callback page. Complete both sides below.

### Meta for Developers

1. Open the correct app in Meta for Developers.
2. Under **Use cases > Authentication and account creation**, verify that both
   `public_profile` and `email` are present and show **Ready for testing**.
3. Under **Facebook Login > Settings**, add this exact Valid OAuth Redirect URI:

   `https://zdmoirbonaweohfihgxh.supabase.co/auth/v1/callback`

4. Under **Settings > Basic**, complete the required app contact email, privacy
   policy URL, terms URL, app domain, and data-deletion instructions.
5. While the app remains in Development mode, add the Facebook account used for
   testing as an Administrator, Developer, or Tester and accept the invitation
   in that Facebook account.
6. When the required fields and permissions are ready, switch the Meta app to
   Live. If Meta requests App Review or business verification, complete that
   operator process before expecting non-role accounts to sign in.

Suggested public URLs:

- App domain: `boardgame-taste.vercel.app`
- Privacy policy: `https://boardgame-taste.vercel.app/en/privacy`
- Terms: `https://boardgame-taste.vercel.app/en/terms`

### Supabase provider settings

In Supabase Dashboard, open **Authentication > Sign In / Providers >
Facebook**, then:

1. Enable Facebook.
2. Enter the App ID from Meta.
3. Enter the Meta App Secret.
4. Confirm the displayed callback URL is exactly
   `https://zdmoirbonaweohfihgxh.supabase.co/auth/v1/callback`.
5. Save and test first with a Meta app role account, then with a normal account
   after the app is Live.

The Supabase Management API can enable the Supabase side, but it cannot switch a
Meta app to Live, accept a tester invitation, or complete App Review. Those are
Meta account operations and must be performed by the app owner.

## Callback behavior

- Password sign-in and password sign-up with an immediate session use the
  locale-scoped callback and then apply MFA/onboarding routing.
- Password sign-up with email confirmation supports both the regular PKCE code
  callback and the server-side `token_hash` email template shown above.
- Connected-account callbacks exchange the provider code server-side and copy
  the resulting secure cookies to the redirect response.
- Logout clears the Supabase cookies on the route response and performs a full
  navigation so authenticated UI cannot remain visible from stale client state.
