# Cloudflare zero-Vercel cutover

Status: release-candidate work in progress, 2026-08-26. The preview Supabase
project is aligned with the repository. Production traffic, production Auth
settings, production database migrations and production secrets remain
unchanged until the gates in this document pass.

## Target architecture

```text
Browser
  ├─ HTML/CSS/JS → Cloudflare Static Assets (no Worker invocation)
  ├─ Auth/session/RLS reads and writes → Supabase directly
  └─ bounded privileged APIs → Cloudflare thin Worker → Supabase

GitHub Actions (daily, disabled by default)
  └─ local Next.js maintenance runner → Supabase + BGG
```

Vercel is not part of the target runtime. The canonical URL can remain
`https://boardgametaste-free.anucha143.workers.dev`; purchasing a domain and
creating a Cloudflare DNS zone are optional. Do not create a Cloudflare Cron
Trigger for the maintenance job on the Free plan: the request and Cron CPU
limit is 10 ms, while the BGG/deletion/social-image work is intentionally
heavier. The disabled GitHub Actions workflow is
`.github/workflows/production-maintenance.yml`.

## What is already complete

- Static shells cover landing, auth, member pages and client-routed detail,
  public-profile and play-edit URLs.
- Static navigations avoid Worker invocation; `/api/*` and `/__edge/*` are the
  only application routes sent to the thin Worker.
- Auth callback and MFA execute in the browser against Supabase; OAuth consent
  activation, AAL checks, authorization, rate limiting and service-role work
  remain fail-closed at the Worker/database boundary.
- Catalog, recommendation, account, avatar, moderation, profile and share-card
  APIs no longer proxy to a compatibility origin.
- Preview migrations match the repository through `202608250006`.
- The Worker config contains no Vercel origin or bypass secret.
- Staging release `5af75226-aa49-4214-afdd-bf7b65befd3e` passed final hosted
  smoke on 2026-08-26: 10 shallow-health and 10 public-profile API requests had
  CPU p95/max `1 ms`; 10 static detail requests returned `200` without a Worker
  tail event or `x-boardgametaste-route`; an originless OAuth-consent mutation
  returned `403`.

## Secret placement

Never paste values into chat, issues, screenshots or committed files.

### Cloudflare Worker secrets

Set these with `wrangler secret put <NAME> --config wrangler.free-gateway.jsonc`
after the production Supabase migration gate passes:

- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SERVICE_ROLE_KEY`
- `RATE_LIMIT_SECRET`
- `CATALOG_DISCOVERY_CURSOR_SECRET`
- `HEALTHCHECK_SECRET`

`DEPLOYMENT_ENV` and `PUBLIC_SITE_URL` are non-secret Wrangler variables. Change
`DEPLOYMENT_ENV` to `production` in the immutable release commit before the
production deploy.

### GitHub Actions secrets and variables

Create a protected GitHub environment named `production`. Store these only as
that environment's secrets, not as repository or organization secrets:

- `PRODUCTION_SUPABASE_URL`
- `PRODUCTION_SUPABASE_PUBLISHABLE_KEY`
- `PRODUCTION_SUPABASE_SERVICE_ROLE_KEY`
- `PRODUCTION_RATE_LIMIT_SECRET`
- `PRODUCTION_CATALOG_DISCOVERY_CURSOR_SECRET`
- `PRODUCTION_CRON_SECRET`
- `PRODUCTION_HEALTHCHECK_SECRET`
- `BGG_APPLICATION_TOKEN`

Production environment variable:

- `SUPPORT_EMAIL`

Repository variable used only to gate scheduled runs:

- `PRODUCTION_MAINTENANCE_ENABLED` — keep absent or `false` until a manual run
  succeeds; set to `true` only after that evidence is recorded.

Generate the rate-limit, cursor, Cron and health secrets independently with a
cryptographically secure random generator. Do not reuse a Supabase or BGG key.

## SMTP and the missing-domain case

No domain is required to host the web application. Email delivery is a separate
issue: Supabase's default mailer is for non-production testing, sends only to
authorized organization-team addresses and is heavily rate limited. Therefore:

1. Continue staging with synthetic team accounts and/or configured OAuth.
2. Do not disable email confirmation simply to work around mail delivery.
3. Before public email sign-up, buy or otherwise control a sending domain,
   select an SMTP provider such as Resend, Postmark, Brevo, SendGrid or AWS SES,
   verify the domain's SPF/DKIM/DMARC records and enter the SMTP host, port,
   username, password, From address and sender name in Supabase Auth.
4. Send separate confirmation, recovery and resend tests to Gmail and Outlook
   before enabling public sign-up.

References: [Supabase custom SMTP](https://supabase.com/docs/guides/auth/auth-smtp)
and [Resend domain verification](https://resend.com/docs/dashboard/domains/introduction).

SMTP is not a blocker for code review or Worker staging. It is a production
public-email gate.

## Cutover sequence

### 1. Verify the release commit

```powershell
npm ci
npm run lint
npm run typecheck
npm test
npm run build
npm run cf:free:types
git diff --exit-code --ignore-space-at-eol -- worker-configuration.free-gateway.d.ts
npm run cf:free:dry-run
```

Run the critical browser journeys against Preview: sign-in, sign-up, callback,
session refresh, AAL1/AAL2 MFA, onboarding, private/public profile, avatar,
moderation, export, deletion request and share card.

### 2. Reconcile production migrations

Fetch/list production history first and compare it with the committed files.
The known compatibility pairs are byte-equivalent schema operations:

- `202608100005` and Preview ledger entry `20260810023516`
- `202608140001` and `202608250001`

Production already records the first item of each pair. After verifying the
production schema still contains the corresponding index/function definitions,
mark only the equivalent compatibility versions as applied in the migration
history. `migration repair` changes only the ledger, not schema SQL. Then use a
production `db push --dry-run`; it should propose only the genuinely new
`202608250002` through `202608250006` migrations. Review and apply those once.
Never run `supabase db reset` against a remote project.

### 3. Configure production Auth

- Set Site URL to `https://boardgametaste-free.anucha143.workers.dev`.
- Allow exactly
  `https://boardgametaste-free.anucha143.workers.dev/en/auth/callback`.
- Keep the previous callback only for the agreed rollback window.
- Verify Google/Facebook/X provider dashboards still use the production
  Supabase `/auth/v1/callback` URL.
- Preserve MFA policy and test AAL1 denial plus AAL2 success.

### 4. Configure and deploy Cloudflare

Set all Worker secrets without printing them, build the same commit and deploy:

```powershell
npm run cf:free:static:build
npx wrangler deploy --config wrangler.free-gateway.jsonc --minify
```

Record the commit SHA and Worker version. Verify:

- static navigation returns `200` without `x-boardgametaste-route`;
- `/api/health` returns `200` with `x-boardgametaste-route: thin-worker`;
- protected `/api/health?deep=1` returns database `ok`;
- the static and API CPU tail gates remain within the Free-plan budget;
- no response or browser bundle exposes a server secret.

### 5. Enable maintenance

Create/protect the GitHub `production` environment, add the GitHub
secrets/variables, run `Production maintenance` manually and inspect its
aggregate result. Manual dispatch is allowed while the schedule flag is off.
Only after that succeeds set
`PRODUCTION_MAINTENANCE_ENABLED=true`. There must be exactly one active
scheduler. Do not expose the local Cron route publicly.

### 6. Retire Vercel

After the same Worker version passes auth/MFA/privacy/mutation/rollback checks:

- disconnect automatic Vercel deployments or archive/delete the Vercel project;
- remove obsolete Vercel callbacks after the rollback window;
- confirm no code, Cloudflare secret, Supabase URL setting or GitHub workflow
  points to a Vercel hostname.

This step is not required to begin Cloudflare staging, but it closes the
zero-Vercel objective.

## Rollback

1. Disable `PRODUCTION_MAINTENANCE_ENABLED` before changing application state.
2. Use `wrangler versions list` and `wrangler rollback <VERSION_ID>` to return to
   the last known-good Worker version.
3. If Auth callbacks changed, restore the previously recorded Site URL and
   redirect allowlist.
4. Database migrations remain forward-only; use a reviewed compensating
   migration or restore procedure, never edit an applied migration.
5. Re-run shallow/deep health and the critical auth/privacy journeys.

Rollback does not require Vercel; the previous Cloudflare Worker version is the
primary web rollback target.
