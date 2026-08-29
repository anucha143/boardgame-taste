# BoardgameTaste runtime stack and AI-agent handoff

Status snapshot: **2026-08-29 (Asia/Bangkok)**  
Repository: `anucha143/boardgame-taste`  
Audited commit: `98bb0c3a3c96913985f8c0e3e80373a75b75f12e` on `master`  
Canonical production URL: <https://boardgametaste-free.anucha143.workers.dev>

This file records the deployed state, not merely the intended architecture. Recheck external systems before making changes because deployments, usage, secrets, and provider settings can change after this date.

## Read this first

- **Cloudflare is the production request path.** Static documents and client bundles are served from Workers Static Assets; selected routes run through a thin Worker.
- **Vercel is not upstream of Cloudflare.** It currently runs an independent full Next.js copy for previews and rollback, and it still consumes Vercel resources when built or visited.
- **There is no custom domain or production DNS record.** The canonical public address is the free `workers.dev` URL above.
- **Supabase is the production data/auth/storage system.** Browser-safe operations use the publishable key with RLS; service-role/secret-key operations remain server-side.
- **Scheduled maintenance runs in GitHub Actions, not Cloudflare Cron or Vercel Cron.**
- Never print, commit, copy into this document, or expose the value of any secret. Secret names are documented below only so the next agent knows where each value belongs.

## Executive topology

```mermaid
flowchart LR
    Browser[Browser]
    CFAssets[Cloudflare Static Assets\nHTML + client bundles]
    CFWorker[Cloudflare thin Worker\nselected /api and edge routes]
    Supabase[Supabase production\nAuth + Postgres/RLS + Storage]
    BGG[BoardGameGeek API]
    GHA[GitHub Actions\ndaily maintenance]
    Vercel[Vercel duplicate Next runtime\npreview + rollback only]

    Browser -->|documents and static bundles| CFAssets
    Browser -->|bounded dynamic API| CFWorker
    Browser -->|Auth/session and RLS-safe client calls| Supabase
    CFWorker -->|REST/Auth/Storage server operations| Supabase
    CFWorker -->|catalog hydration when allowed| BGG
    GHA -->|isolated maintenance runner| Supabase
    GHA -->|scheduled BGG refresh| BGG
    Browser -. old or preview Vercel URL only .-> Vercel
    Vercel -. independent; not in Cloudflare path .-> Supabase
```

### Request flows

1. **Static page:** browser -> Cloudflare Static Assets. A matching asset is served without entering the Worker unless its route matches `run_worker_first`.
2. **Thin API:** browser -> Cloudflare Worker -> Supabase and, for bounded catalog work, BGG. The Worker does not proxy to a Vercel compatibility backend.
3. **Auth:** sign-in, sign-up, callback, session refresh, and MFA use Cloudflare-hosted client shells that communicate with Supabase Auth. Authorization, mutation origin checks, and required assurance level are revalidated fail-closed at API/server boundaries.
4. **Maintenance:** GitHub Actions builds an isolated local Next.js maintenance server and invokes the maintenance endpoint using GitHub production secrets. No public Cloudflare cron endpoint is enabled.
5. **Vercel:** a visitor reaches Vercel only by opening a Vercel URL. Those requests do not pass through Cloudflare.

## Current production state

### Cloudflare

| Item                       | Audited value                                                     |
| -------------------------- | ----------------------------------------------------------------- |
| Worker                     | `boardgametaste-free`                                             |
| Public URL                 | <https://boardgametaste-free.anucha143.workers.dev>               |
| Wrangler config            | `wrangler.free-gateway.jsonc`                                     |
| Worker entry               | `cloudflare-free-gateway.ts`                                      |
| Static asset directory     | `.cloudflare-static-shell`                                        |
| Active deployment ID       | `3984ddd6-91e4-4b18-b1d9-01193f5a6dcf`                            |
| Active version ID          | `c751298c-aa0e-42fe-81c3-132b4b2981aa` at 100%                    |
| Deployment annotation      | `Production cutover 98bb0c3 privacy gates passed`                 |
| Deployment time            | `2026-08-28T09:49:40Z`                                            |
| Health check on 2026-08-29 | HTTP 200, `x-boardgametaste-route: thin-worker`, body status `ok` |
| Custom domain/DNS          | None                                                              |

Static assets use `run_worker_first` only for:

- `/__edge/*`
- `/_next/*`
- `/api/*`

The production split was smoke-tested during cutover: static shell requests did not invoke the Worker, and sampled thin-API CPU was well below the 8 ms p95 target. Re-run a hosted smoke/tail test after any Worker, routing, or asset packaging change.

The Wrangler config declares a Cloudflare Images binding, but the current Next.js configuration sets `images.unoptimized: true`; application images are delivered origin-direct rather than through Vercel Image Optimization. Do not assume the binding is the active application image path without tracing the specific route.

### Supabase

| Item               | Audited value                                       |
| ------------------ | --------------------------------------------------- |
| Project            | `BoardgameTaste`                                    |
| Project ref        | `zdmoirbonaweohfihgxh`                              |
| Region             | `ap-southeast-1`                                    |
| Status             | `ACTIVE_HEALTHY`                                    |
| Applied migrations | 32                                                  |
| Latest migration   | `202608280001`                                      |
| Auth Site URL      | <https://boardgametaste-free.anucha143.workers.dev> |
| Email confirmation | Required                                            |
| SMTP               | Gmail SMTP, port 587, sender name `BoardgameTaste`  |
| OAuth providers    | Google and Facebook enabled                         |
| MFA                | TOTP enroll and verify enabled                      |

The current redirect allowlist includes the canonical Cloudflare callback, local development callbacks, and legacy Cloudflare/Vercel callbacks retained for rollback. In particular, old Vercel callback URLs still exist. Remove those only after Vercel retirement is approved and the canonical callback has been tested again.

Security model:

- Browser code may receive `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`.
- Browser database access depends on PostgreSQL Row Level Security and least-privilege grants.
- `SUPABASE_SERVICE_ROLE_KEY` must remain backend-only because it bypasses RLS.
- Protected APIs validate the user/session, MFA/AAL state, authorization, and mutation origin at the server boundary; ambiguous/stale assurance fails closed.
- Avatar and profile-social-card buckets are private. Private-profile projection was corrected by migration `202608280001_fail_closed_private_profile_projection`.

### GitHub Actions and scheduled maintenance

CI is defined in `.github/workflows/ci.yml` and covers quality, Cloudflare bundles/free split, browser tests, and local Supabase integration.

Production maintenance is defined in `.github/workflows/production-maintenance.yml`:

- Schedule expression: `17 3 * * *` (03:17 UTC daily; GitHub may start a scheduled job later).
- Manual `workflow_dispatch` is also enabled.
- Repository variable `PRODUCTION_MAINTENANCE_ENABLED` is `true`.
- The job uses the protected GitHub environment named `production`.
- It builds an isolated Next.js server with fixture build-time settings, then runs the refresh with production runtime secrets.
- Cloudflare has no production Cron trigger for this job, and the Vercel project has no configured Cron definition.
- Audited scheduled run `33184774434` succeeded. Its refresh result reported `refreshed: 50`, no failed background jobs, no failed social artifacts, and no failed account deletions.

Run evidence: <https://github.com/anucha143/boardgame-taste/actions/runs/33184774434>

## What Vercel is doing now

Vercel is still active, but it is **not required to serve the Cloudflare production site**.

### Active behaviors

1. The Vercel project `boardgame-taste` remains connected to `anucha143/boardgame-taste`.
2. `master` is its production branch, so a push/merge to `master` creates another Vercel Production deployment.
3. Other branches and pull requests create Vercel Preview deployments and GitHub Vercel checks.
4. Each deployment is a full Next.js build with server functions/API routes. Visiting one can consume builds, Functions, Edge Requests, transfer, and related Vercel quotas.
5. Vercel environment variables and encrypted production/preview secrets remain configured.
6. Vercel has no custom domain in this team and is not used as a backend by the Cloudflare Worker.

The latest `master` deployment observed in this audit was:

| Item                  | Value                                                        |
| --------------------- | ------------------------------------------------------------ |
| Deployment ID         | `dpl_FUTQRprWJxA5giHVzuksg8QnWtn7`                           |
| Immutable URL         | `boardgame-taste-gtarcx6rv-shiniji123s-projects.vercel.app`  |
| Source                | Git, commit `98bb0c3`                                        |
| Status                | `READY`, target `production`                                 |
| Attached branch alias | `boardgame-taste-git-master-shiniji123s-projects.vercel.app` |
| Image behavior        | Current code has `images.unoptimized: true`                  |

### Why the Vercel Image Optimization warning still appeared

The supplied Vercel email is an **email snapshot**, not a live meter. It reports that the Hobby team had reached 75% of the included 100,000 monthly Image Optimization Cache Write units (approximately 75,000 units at that moment).

Two public Vercel aliases are still pinned to older CLI deployments from branch `codex/fix-onboarding-catalog-picker`:

| Public alias                 | Pinned deployment                                                                                | Commit    | Current page evidence                           |
| ---------------------------- | ------------------------------------------------------------------------------------------------ | --------- | ----------------------------------------------- |
| `boardgame-taste.vercel.app` | `dpl_FtH9kUFimDSkdq6QYZgYA4CyRKaE` / `boardgame-taste-7abf85ti7-shiniji123s-projects.vercel.app` | `f1a0828` | Game page returned 32 `/_next/image` references |
| `meeple-mate.vercel.app`     | `dpl_EL3RLQFJNnFtnogd4wuoQnFynudw` / `boardgame-taste-ip5o5ude5-shiniji123s-projects.vercel.app` | `c59d60b` | Game page returned 32 `/_next/image` references |

On 2026-08-29, both old aliases returned HTTP 200 with `x-vercel-cache: MISS`. The latest `master` Vercel alias returned zero `/_next/image` references for the same page, and the Cloudflare page also returned zero.

Vercel counts cache-write units when transformed images are stored on cache `MISS` or `STALE`; units are measured in 8 KB blocks, so one image can account for more than one write unit. Consequently, visitors or bots hitting the two old public aliases can continue creating Image Optimization usage even though the current branch has disabled optimization. Cloudflare traffic itself does not cause these Vercel writes.

Check the Vercel Usage dashboard for the exact live total; the CLI audit did not provide a real-time usage meter.

### Vercel variables still present

The audit found these names in Vercel Production and/or Preview. Values were intentionally not read into this document:

- Public/config: `NEXT_PUBLIC_SITE_URL`, `NEXT_PUBLIC_SUPPORT_EMAIL`, `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION`, `APP_DATA_MODE`, `BGG_ADAPTER_MODE`, `LOG_LEVEL`, and catalog feature flags.
- Sensitive: `SUPABASE_SERVICE_ROLE_KEY`, `BGG_APPLICATION_TOKEN`, `RATE_LIMIT_SECRET`, `CATALOG_DISCOVERY_CURSOR_SECRET`, `CRON_SECRET`, and `HEALTHCHECK_SECRET`.

These variables are a cleanup and rotation concern if Vercel is retired. Do not delete them first: remove public traffic and callback dependencies, verify Cloudflare/GitHub ownership, then remove and rotate them in a controlled change.

## Stack inventory

| Layer                       | Technology and current role                                                                                                                |
| --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------ |
| Language/runtime            | TypeScript 6.0, Node.js 24+, npm 11.13.0                                                                                                   |
| Web application             | Next.js 16.2.11 App Router; full Next runtime remains useful for local development, tests, maintenance, and Vercel rollback                |
| UI                          | React 19.2.7, Tailwind CSS 4.3.2, Base UI 1.6, Motion 12.23                                                                                |
| Validation                  | Zod 4.4                                                                                                                                    |
| Cloudflare packaging        | Custom static-shell scripts, esbuild 0.28.2, Wrangler 4.126; OpenNext Cloudflare 1.20.2 remains available for full-runtime builds/dry runs |
| Production edge             | Cloudflare Workers Static Assets plus `cloudflare-free-gateway.ts` thin Worker                                                             |
| Data                        | Supabase-hosted PostgreSQL with migrations, RLS, generated database types, and pgTAP policy tests                                          |
| Authentication              | Supabase Auth with email confirmation, Google/Facebook OAuth, TOTP MFA, browser sessions, and fail-closed AAL checks                       |
| Object storage              | Supabase Storage; private avatar and profile-social-card buckets                                                                           |
| External catalog            | BoardGameGeek XML/API integration using `fast-xml-parser` and the approved BGG application token                                           |
| Email                       | Supabase custom SMTP through Gmail SMTP                                                                                                    |
| Scheduled/background work   | GitHub Actions production-maintenance workflow; no Cloudflare or Vercel cron in the active design                                          |
| Compatibility/rollback host | Vercel full Next.js deployments; currently off the canonical request path                                                                  |
| Tests                       | Vitest 4.1, Playwright 1.61, Supabase CLI 2.109/local Postgres, ESLint 9, TypeScript checks                                                |
| Knowledge map               | `graphify-out/`, updated with `graphify update .` after code/document changes                                                              |

## Secret ownership matrix

Values must never be copied between systems through chat or committed files. Use each provider's secret store/CLI with standard input where supported.

| Store                                    | Secret/config names                                                                                                                                                                                                                                                        | Why it exists                                                                        |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------ |
| Cloudflare Worker secrets                | `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, `RATE_LIMIT_SECRET`, `CATALOG_DISCOVERY_CURSOR_SECRET`, `HEALTHCHECK_SECRET`                                                                                                                      | Thin APIs and health/catalog controls                                                |
| GitHub `production` environment secrets  | `PRODUCTION_SUPABASE_URL`, `PRODUCTION_SUPABASE_PUBLISHABLE_KEY`, `PRODUCTION_SUPABASE_SERVICE_ROLE_KEY`, `PRODUCTION_RATE_LIMIT_SECRET`, `PRODUCTION_CATALOG_DISCOVERY_CURSOR_SECRET`, `PRODUCTION_CRON_SECRET`, `PRODUCTION_HEALTHCHECK_SECRET`, `BGG_APPLICATION_TOKEN` | Daily/manual maintenance runner                                                      |
| GitHub `production` environment variable | `SUPPORT_EMAIL`                                                                                                                                                                                                                                                            | Public support configuration for maintenance build/runtime                           |
| Supabase                                 | Database credentials, publishable/secret API keys, OAuth provider credentials, SMTP credential                                                                                                                                                                             | Managed Auth, database, storage, email, and OAuth                                    |
| Vercel                                   | Public config plus older production/preview copies of service secrets                                                                                                                                                                                                      | Only for the independent Vercel runtime; should be removed/rotated during retirement |

Do not add `CRON_SECRET` or `BGG_APPLICATION_TOKEN` to the public Cloudflare shell. The current Cloudflare Worker does not expose a public production cron route.

## Known risks and open cleanup

1. **Old Vercel aliases still use Vercel Image Optimization.** This is the most likely source of continuing cache-write usage.
2. **Vercel Git auto-deploy is still enabled.** Every `master` merge creates a duplicate Production build, and PRs create Preview builds.
3. **Production-like secrets remain in Vercel Preview/Production.** Retiring Vercel should include deletion and rotation after traffic/callback dependencies are removed.
4. **Legacy Vercel callback URLs remain in Supabase Auth.** They preserve rollback today but should not remain indefinitely.
5. **There is no custom domain.** `workers.dev` is canonical; no DNS cutover is pending unless the owner later purchases or supplies a domain.
6. **Gmail SMTP has provider limits.** Basic auth configuration is live, but a real-inbox deliverability test should be repeated after any SMTP/OAuth change.
7. **Two old PRs remain open:** PR #10 (`fix/vercel-image-usage`) and PR #9 (`codex/bgg-catalog-plan5-safe-rollout`). Their branches/checks predate the current architecture; do not merge them without rebasing and reassessing whether their work is already superseded.

## Recommended Vercel retirement sequence

This is the recommended next operation, but it is an external production change and requires explicit owner approval before execution.

1. Capture the current Vercel deployment/alias/environment inventory and the current Vercel Usage screenshot.
2. Verify Cloudflare static, thin API, Auth callback/session refresh, MFA, mutation/privacy, and the most recent scheduled maintenance run.
3. Stop image usage first by moving the two old public aliases to the current unoptimized deployment or by removing access to those old aliases. Decide whether preserving an immediately usable Vercel rollback URL is still required.
4. Observe Cloudflare and auth for a defined soak period. Keep one known-good, tested rollback procedure during this period.
5. Disconnect Vercel Git integration or configure ignored builds so `master` and PR pushes no longer generate duplicate deployments.
6. Remove legacy Vercel callbacks from the Supabase redirect allowlist and retest email/OAuth callback flows on Cloudflare.
7. Remove Vercel Production/Preview environment variables and secrets, then rotate sensitive values that Vercel previously held. Update Cloudflare/GitHub/Supabase with rotated values as applicable and retest.
8. Close or supersede stale PRs #9 and #10.
9. Delete the Vercel project only after the owner accepts that Vercel rollback is no longer needed. Project deletion is the final, destructive step.

Do not delete the Vercel project, aliases, deployments, environment variables, or Supabase callbacks out of order. Doing so can remove rollback capability or break users following an old auth link.

## Next-agent verification checklist

Start with read-only checks and compare them with this snapshot:

```powershell
git status --short --branch
git rev-parse HEAD
npx wrangler deployments status --config wrangler.free-gateway.jsonc --json
Invoke-WebRequest -Uri 'https://boardgametaste-free.anucha143.workers.dev/api/health' -UseBasicParsing
gh run list --workflow production-maintenance.yml --limit 5
gh pr list --state open
npx vercel project inspect boardgame-taste
npx vercel alias ls
npx vercel env ls
```

Safety requirements:

- Do not display secret values in terminal output, logs, commits, PR bodies, or this handoff.
- Do not use a Vercel, Supabase, Cloudflare, or GitHub destructive command until the exact target and rollback consequence have been reviewed.
- Before changing Auth redirects, test sign-in, sign-up, email confirmation, OAuth callback, session refresh, and MFA with a synthetic account.
- Before/after Cloudflare changes, tail the Worker and prove static shells do not invoke it; measure thin-API CPU p95 against the 8 ms target.
- Delete synthetic users and test artifacts after testing.
- Run the full repository verification appropriate to the diff and then run `graphify update .`.

## Source-of-truth files

- `wrangler.free-gateway.jsonc` — production Cloudflare bindings, static asset routing, public vars, and required secret names.
- `cloudflare-free-gateway.ts` — thin Worker routes, authorization, rate limiting, catalog calls, and asset fallback.
- `scripts/package-cloudflare-static-shell.mjs` — documents/client shells packaged for Cloudflare.
- `scripts/check-cloudflare-free-split.mjs` — verifies the free split and rejects a Vercel compatibility-backend dependency.
- `next.config.ts` — Next security headers and origin-direct/unoptimized image policy.
- `src/components/auth-callback-client.tsx` and `src/modules/auth/mfa.ts` — Cloudflare client callback and fail-closed MFA/AAL behavior.
- `supabase/config.toml`, `supabase/migrations/`, and `supabase/tests/` — local Auth/storage configuration, production schema history, and RLS tests.
- `.github/workflows/ci.yml` — CI gates.
- `.github/workflows/production-maintenance.yml` — production scheduler and secret boundary.
- `.vercel/project.json` — local link to the retained Vercel project; it is not evidence that Vercel is in the Cloudflare request path.
- `docs/CLOUDFLARE_ZERO_VERCEL_CUTOVER.md` — cutover design/runbook. Use this dated handoff for current audited state if older status text conflicts.

## Official behavior references

- [Vercel Git deployments](https://vercel.com/docs/git) — connected branches and PRs create Production/Preview deployments.
- [Vercel Image Optimization limits and pricing](https://vercel.com/docs/image-optimization/limits-and-pricing) — transformations, cache reads, and 8 KB cache-write units.
- [Vercel Image Optimization behavior](https://vercel.com/docs/image-optimization) — `MISS`/`STALE` behavior and disabling optimization.
- [Cloudflare Workers Static Assets routing](https://developers.cloudflare.com/workers/static-assets/routing/worker-script/) — asset-first behavior and `run_worker_first`.
- [Cloudflare Static Assets billing](https://developers.cloudflare.com/workers/static-assets/billing-and-limitations/) — static asset requests versus Worker invocations.
- [Supabase secure frontend access](https://supabase.com/docs/guides/database/secure-data) — publishable keys, RLS, and why service-role/secret keys must stay server-side.
