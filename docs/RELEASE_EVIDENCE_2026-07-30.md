# BoardgameTaste production release evidence — 2026-07-30

This record supersedes `RELEASE_EVIDENCE_2026-07-19.md` for the release described
below. It distinguishes automated evidence, production smoke evidence, and
owner-operated gates. An unchecked gate must not be reported as complete.

## Release identity

| Item                         | Recorded value                                        |
| ---------------------------- | ----------------------------------------------------- |
| Repository                   | `anucha143/boardgame-taste`                           |
| Pull request                 | `#2` — auth reliability and expanded BGG discovery    |
| Release commit               | `7b5f2425ba2c05684bcc7e321383db87eb049ddb`            |
| Feature commit               | `01058bb75db2515abb23c6d72ecac5fc41c555bc`            |
| Production deployment        | `dpl_HhTzonFaHDbN6jwt3UmsKw2iu4mm`                    |
| Production URL               | `https://boardgame-taste.vercel.app`                  |
| Deployment region            | `iad1`                                                |
| Deployment ready             | 2026-07-30 00:36 Asia/Bangkok                         |
| Latest database migration    | `202607300001_harden_function_execute_privileges.sql` |
| Prior healthy web deployment | `dpl_6XNVs3d9Yd2AMvMQLQjjwpv3aNX6`                    |
| Prior healthy commit         | `42687bded8d56d64e0b8669bc4c26ef8a5aee9b7`            |

The prior deployment and commit are the web rollback targets. The database
migration is forward-only and preserves the intended service-role access, so a
web rollback does not require a schema rollback.

## Delivered behavior

- The magic-link route explicitly copies Supabase PKCE verifier cookies onto the
  returned response, and the callback explicitly copies exchanged session
  cookies onto its redirect response.
- First-time and returning-user copy no longer assumes “Welcome back”.
- The sign-in flow explains confirmation email versus returning-user magic link,
  prevents rapid resend attempts, and provides expired-link recovery.
- Cached BGG descriptions normalize bounded double-encoded entities, including
  the literal `&amp;mdash;` defect, before rendering.
- Game detail and cards show an accessible five-band complexity label plus the
  exact BGG weight.
- Category and mechanic pills deep-link to Discover.
- Discover initially browses the complete indexed Production catalog and
  supports title, players, maximum time, complexity, game type, category,
  mechanic, and sort filters.
- Internal Supabase `SECURITY DEFINER` helpers and worker functions are no longer
  executable by `anon` or `authenticated`; intended public/member RPC access is
  preserved.

## Automated release checks

| Check                                     | Result                 |
| ----------------------------------------- | ---------------------- |
| GitHub Actions run                        | `30475498293` — passed |
| Quality job                               | Passed in 1m31s        |
| Unit suite                                | 49 tests passed        |
| TypeScript, ESLint, Production build      | Passed                 |
| Browser job                               | Passed in 5m41s        |
| Chromium, Firefox, WebKit journeys        | Passed                 |
| Real local-Supabase browser journey       | Passed in 5m43s        |
| Targeted responsive/accessibility journey | 7/7 passed             |
| 320 px reflow                             | Passed                 |
| Serious automated axe findings            | None                   |

GitHub reported a non-blocking platform annotation that v4 checkout/setup-node
actions target deprecated Node 20 and are forced onto Node 24 by the runner. The
application itself builds on Node 24.

## Production smoke evidence

Verified against deployment `dpl_HhTzonFaHDbN6jwt3UmsKw2iu4mm` after its
Production alias was assigned:

| Check                                 | Result                                                             |
| ------------------------------------- | ------------------------------------------------------------------ |
| `GET /api/health`                     | `200`, status `ok`                                                 |
| `GET /api/catalog/browse`             | `200`, 33 indexed games                                            |
| Catalog images                        | 32/33 source images; the remaining entry uses the product fallback |
| Catalog categories                    | 33/33                                                              |
| Catalog mechanics                     | 32/33                                                              |
| Catalog complexity                    | 33/33                                                              |
| Catalog types                         | 23 base games, 10 expansions                                       |
| BGG description sample                | Game `475207` renders an em dash; no literal entity is visible     |
| Detail taxonomy links                 | Three category links and five mechanic links in the checked sample |
| Discover query state                  | Category deep link restores the selected filter                    |
| Production responsive check           | No horizontal overflow at 320 × 720                                |
| Canonical sitemap host                | `boardgame-taste.vercel.app`                                       |
| Legacy brand in sitemap               | Absent                                                             |
| Legacy `meeple-mate.vercel.app` alias | Removed; returns `404`                                             |
| Runtime error clusters after deploy   | None                                                               |

The checked page response includes HSTS, CSP, `X-Content-Type-Options`,
`X-Frame-Options`, Referrer Policy, and Permissions Policy headers.

No BGG application token, service-role key, cron secret, rate-limit secret, or
healthcheck secret name was found in the generated browser assets.

## Authentication evidence and required owner retest

The earlier production log showed that Supabase confirmed the address but never
recorded a sign-in session. The server generated the PKCE verifier inside a route
client, but the response returned by the application did not receive that
cookie. Regression coverage now proves that the verifier cookie and no-store
headers are applied to the magic-link response, while the callback applies
session cookies before redirecting.

The automated real-Supabase journey passed on the release commit. A final
mailbox-to-browser Production retest remains owner-operated because it sends a
real email:

1. Open `https://boardgame-taste.vercel.app/en/auth/sign-in`.
2. Wait until any resend countdown reaches zero.
3. Request one new link and use only the newest email once.
4. Confirm the browser reaches onboarding or the originally requested page.
5. If a stale email was already opened, return to sign-in and request a new link
   instead of reopening it.

The generic Supabase sender/template is expected while the project uses default
SMTP. Branded auth email requires a configured custom SMTP provider on the
applicable Supabase plan.

## Security review

The Production ACL was queried after applying the migration:

- Internal claim, cleanup, trigger, and rate-limit functions: no `anon` or
  `authenticated` execution; service role retained where required.
- Public profile projection: intentionally callable by anonymous and signed-in
  visitors.
- Current-member and moderation RPCs: callable only by signed-in users and still
  enforce their internal authorization checks.
- Server-only catalog/cache/worker tables: RLS enabled with no client policies by
  design.

The remaining Supabase advisor warnings are intentional public/member
`SECURITY DEFINER` entry points plus leaked-password protection. BoardgameTaste
does not offer password authentication, so the password warning does not affect
the current magic-link-only flow. Re-review it before adding passwords.

## Protected operations evidence

- [x] Missing/incorrect deep-health and cron credentials return `401` without
      leaking configuration.
- [x] Production environment contains encrypted `HEALTHCHECK_SECRET`,
      `CRON_SECRET`, `RATE_LIMIT_SECRET`, BGG token, and Supabase server credentials.
- [ ] Positive `200` deep-health invocation using the deployed secret.
- [ ] Positive protected cron invocation or evidence from the next scheduled
      `03:00 UTC` run.

The local Vercel CLI could list the encrypted Production variables but did not
inject a value matching the deployed secrets. The values were not exported,
printed, or rotated to force a passing result. Run
`scripts/verify-production.mjs` inside an approved environment where the secret
manager injects the Production values. Set
`RUN_PRODUCTION_MAINTENANCE=1` only when an operator explicitly intends to run
the protected maintenance worker.

## Remaining public-beta owner gates

- [ ] Monitoring provider connected; warning and critical alerts delivered to a
      named primary and backup operator.
- [ ] Isolated database and avatar restore drill with recorded RTO/RPO.
- [ ] Legal/privacy/operator review and named backup operator.
- [ ] Manual Safari on macOS, keyboard-only, and screen-reader release-candidate
      journeys.
- [ ] The Production mailbox-to-browser magic-link retest above.
- [ ] Positive protected deep-health and cron evidence.

The release is deployed and available at the Production URL, but these unchecked
owner-operated gates prevent describing it as fully ready for an unrestricted
public beta.

## Rollback

If the new release causes a production regression:

1. Reassign the Production alias to
   `dpl_6XNVs3d9Yd2AMvMQLQjjwpv3aNX6`.
2. Verify shallow and protected deep health.
3. Re-run sign-in, Discover, game detail, and a private account mutation.
4. Preserve request IDs and runtime logs without copying email addresses,
   private notes, or secret values.
5. Fix database behavior with a new compensating migration; do not edit or
   reverse an already-applied migration in place.
