# BoardgameTaste — New Chat Agent Handoff

> **Prepared:** 2026-08-02 (Asia/Bangkok)  
> **Purpose:** Give a new Codex chat enough verified context to continue safely without rereading the entire conversation or spending unnecessary credits.  
> **Owner guide (ภาษาไทย):** เปิดโปรเจกต์นี้ในแชทใหม่ แล้วพิมพ์ข้อความในหัวข้อ **Copy-paste prompt for the new chat** ด้านล่าง Agent จะอ่านไฟล์นี้และตรวจเฉพาะข้อมูลที่จำเป็นก่อนเริ่มงาน

This file is the current handoff source. It supersedes release identity and status statements in older release evidence documents, but it does **not** replace the product requirements, architecture decisions, or Operations Runbook.

## Copy-paste prompt for the new chat

Copy only the block below into the new chat:

```text
Continue developing BoardgameTaste from docs/AGENT_HANDOFF_2026-08-02.md.

Read that handoff first. Follow AGENTS.md and use the existing Graphify knowledge graph before broad source exploration. Verify the current Git state and any external production state you rely on; do not assume old evidence is still current. Preserve the product invariants, privacy rules, English-only runtime, BGG attribution, and existing legacy storage-key compatibility.

Start with the "Next Agent: exact starting sequence" section. Tell me briefly what you verified, then continue with the highest-priority unfinished item that is safely actionable. Do not expose secrets, invoke production maintenance, create production test data, change external services, push, merge, or deploy unless my current request authorizes it. If implementation is requested, run proportionate tests and update this handoff before finishing.
```

## One-screen status

- Product: **BoardgameTaste**, an English-only, privacy-first board-game discovery and public profile application.
- Repository branch: `master`.
- Current verified Git SHA: `963ea303b59075d543520d52ef5d7287232ae2b5` on `origin/master`.
- Application working tree: the local checkout is on `codex/bgg-catalog-plan3-discover-ui` at `963ea303b59075d543520d52ef5d7287232ae2b5` and contains the uncommitted release-handoff update plus the in-progress Plan 3 work.
- Latest merged work: PR #8, merging the Phase 1 catalog hardening and Plan 2 discovery remediation into `master` as `963ea30`.
- Latest verified production deployment: `dpl_426LX82cgWYRT3Q8pfpGFLrGoHn7`, READY on Vercel and mapped to both production aliases.
- Latest observed GitHub Actions run: post-merge run `31323955789` passed `quality`, `browser`, and `supabase` for exact merge SHA `963ea30`.
- BGG application: approved; server-side production token configured.
- Supabase production migrations for removal of the adult gate and optional MFA/AAL enforcement: applied.
- Main remaining release risks are owner/operations gates, especially password signup/sign-in verification, monitoring, restore testing, legal/operator review, and manual Safari/accessibility verification.
- Do not treat production as fully public-beta-ready until those gates have evidence.

## Product invariants — do not change casually

1. The public brand is `BoardgameTaste`. Use `boardgame-taste` for repository, deployment, package, and filename slugs.
2. The runtime product is **English only**. `/en` is canonical; `/th` is legacy and redirects to the equivalent `/en` route. Do not add a language selector.
3. BoardgameTaste is currently an independent, non-commercial community project.
4. BoardGameGeek data remains attributed to BGG. Never imply affiliation, copy BGG's visual identity, or remove attribution.
5. `BGG_APPLICATION_TOKEN`, service-role keys, health/cron/rate-limit secrets, and SMTP credentials are server-only. Never put them in `NEXT_PUBLIC_*`, browser bundles, logs, screenshots, commits, or chat.
6. Recommendations are deterministic and explainable. Do not call them AI and do not train on BGG or private user data.
7. Privacy is allowlist-based. Private notes, participant names, exact or broad play locations unless explicitly permitted, contact data, moderation records, and unpublished fields must not enter public HTML, metadata, analytics, logs, social cards, or API responses.
8. Keep existing `meeplemate-*` browser-storage keys and legacy request headers unless a backward-compatible migration is included. Silent renames can destroy drafts or break existing clients.
9. Applied database migrations are forward-only. Never edit an already-applied migration; add a new migration.
10. The former blanket “I am at least 18” gate was intentionally removed. The legal stance is a general-audience 13+ service with guardian permission where applicable; do not reintroduce the checkbox without an owner/legal decision.
11. Animations should be subtle, accessible, and respect `prefers-reduced-motion`. 21st.dev may be used as design inspiration, but verify component licenses and adapt components to the existing design system rather than copying a site wholesale.

## Release identity and rollback

| Item                       | Current verified value                                                                                                |
| -------------------------- | --------------------------------------------------------------------------------------------------------------------- |
| GitHub repository          | `anucha143/boardgame-taste`                                                                                           |
| Production branch          | `master`                                                                                                              |
| Current SHA                | `963ea303b59075d543520d52ef5d7287232ae2b5`                                                                            |
| Deployment source          | `origin/master` merge commit `963ea30`; owner-authorized Vercel redeploy of that exact Git source                     |
| PR #8                      | `https://github.com/anucha143/boardgame-taste/pull/8`                                                                 |
| PR #8 merge purpose        | Phase 1 catalog hardening and Plan 2 discovery correctness, cursor security, performance, telemetry, and verification |
| PR #8 pre-merge CI         | GitHub Actions run `31322510755`, all jobs passed for head `87834b2`                                                  |
| Post-merge CI              | GitHub Actions run `31323955789`, all jobs passed for merge SHA `963ea30`                                             |
| Vercel project ID          | `prj_7cgfMAvCzElbOw7bro8Uj2lSfE4I`                                                                                    |
| Vercel team ID             | `team_dDRl9vnZ4PWhNuRE63K3ZdPE`                                                                                       |
| Latest deployment ID       | `dpl_426LX82cgWYRT3Q8pfpGFLrGoHn7`                                                                                    |
| Latest immutable URL       | `boardgame-taste-96xgr5yxw-shiniji123s-projects.vercel.app`                                                           |
| Latest known state         | `READY`, production, region `iad1`                                                                                    |
| Canonical production alias | `https://boardgame-taste.vercel.app`                                                                                  |
| Compatibility alias        | `https://meeple-mate.vercel.app`                                                                                      |
| Supabase project ref       | `zdmoirbonaweohfihgxh`                                                                                                |
| Public support email       | `anucha.sae.work@gmail.com`                                                                                           |

### Primary rollback target

- Deployment ID: `dpl_5ak7iCozWwZRsmKwoYfpVy98MgyL`
- Immutable URL: `boardgame-taste-36wo2f8ei-shiniji123s-projects.vercel.app`
- Git SHA: `6cb2cfe63fc196de9795318f7a205fc1d4aca256`
- This was the READY deployment mapped to both production aliases immediately before the Plan 2 release.

An older fallback exists at deployment `dpl_BAXHeR1Le9QfMuxvvLtyndJ5DYXs`, URL `boardgame-taste-qnm12gsqp-shiniji123s-projects.vercel.app`, SHA `3d86f3d991c5c656dd3d5305068867f5ebf7be04`. An older fallback remains at deployment `dpl_9VaemHmMsAKNbibfZ5qZ5CrSPNPX`, URL `boardgame-taste-ezc98nml1-shiniji123s-projects.vercel.app`, SHA `bfb2c9554bb063ebe5da9622b50b68208ec38d3d`.

Never execute a rollback only because this document lists a target. First verify the incident, the currently mapped alias, database compatibility, and explicit operator authorization.

## Architecture in brief

- Framework: Next.js 16 App Router, React 19, TypeScript 6.
- Runtime requirement: Node.js 24 or newer.
- Styling/UI: Tailwind CSS 4, Base UI, Lucide icons, Motion.
- Data/auth/storage: Supabase Postgres, Auth, RLS, RPCs, and private avatar storage.
- External catalog: BGG XML API through a server-only adapter and Supabase-backed cache.
- Image processing: Sharp; avatar output is normalized WebP with metadata removed.
- Social output: QR code and server-rendered/downloadable 1080 × 1350 PNG profile card.
- Validation/tests: Zod, Vitest, Playwright, axe, pgTAP, local Supabase journey.
- Deployment/CI: Vercel and GitHub Actions.
- Architectural direction: modular monolith. Read `docs/architecture/ADR-001-modular-monolith.md` and `docs/architecture/ADR-002-bgg-adapter-and-cache.md` before changing module boundaries or BGG caching.

Use `graphify query`, `graphify explain`, or `graphify path` before broad source browsing. The graph is in `graphify-out/` and is intended to reduce token use.

## Delivered functionality

### Authentication and account security

- Separate **Sign in** and **Create profile** pages and wording.
- Existing-account sign-in uses `shouldCreateUser: false`.
- Account creation is a distinct flow while responses remain enumeration-resistant.
- Magic-link callback and expired-link recovery show useful, safe messages.
- The user should request a new link and use only the newest email; older links may be invalidated.
- Optional TOTP 2FA is available in Account settings.
- Accounts with a verified factor require AAL2 for sensitive actions at the application and database/RLS/RPC layers.
- Data export, account deletion/purge, moderation, reporting, blocking, and security headers exist.
- The 18+ checkbox and database requirement were removed.

### Profile image and social sharing

- Avatar upload supports file selection and drag/drop, immediate preview, client resizing, and WebP conversion.
- Server-side Sharp processing normalizes dimensions/type and strips metadata.
- Storage uses a private owner-scoped path; public delivery passes through privacy-aware application behavior.
- Public profile includes an identity header, image-led game shelf, stats, preferences, and controlled visibility.
- Sharing supports copy-link, native Web Share, QR code, and a downloadable portrait PNG suitable for Facebook or Instagram.
- Social-card generation must use only the public-profile allowlist.

### BGG discovery and game details

- BGG production application is approved and its token is configured server-side.
- Live search, game detail, hot list, retry/backoff, 202 handling, 429 handling, and cache fallback exist.
- Game information includes real images, categories, mechanics, player counts, playtime, rating, and complexity.
- Discovery filters use the indexed catalog instead of filtering only the original small popular-game list.
- Category and mechanic chips can deep-link into discovery filters.
- BGG encoded description text such as `&amp;mdash;` is normalized to the intended dash.
- Concurrent same-game hydration is single-flight and taxonomy inserts are idempotent to avoid cache races.
- Tests and load checks should use fixtures by default to avoid unnecessary BGG traffic.

### Onboarding, dashboard, library, and profile

- Each onboarding Continue transition scrolls the next step to the top.
- Game choices use real artwork where available and are informed by earlier category/mechanic preferences.
- Dashboard/profile surfaces favorite and recent games, preferred mechanics/categories, and approximate complexity taste.
- Account state is optimistic where safe, but add/edit play waits for server acknowledgement.
- Conflict responses retain authoritative server state rather than overwriting it.
- Remote account state is synchronously mirrored into the current ref after hydration; saving remains disabled until hydration completes. This prevents a fast user action from overwriting real data with an empty initial snapshot.
- Public-profile lookup and privacy behavior have local/automated coverage; a real public production profile still needs a controlled manual smoke test.

## Production database state

The following repository migrations are known to be applied to production under Supabase-generated application versions:

| Repository migration                        | Production application version | Purpose                                               |
| ------------------------------------------- | ------------------------------ | ----------------------------------------------------- |
| `202607300002_remove_adult_gate.sql`        | `20260730130901`               | Remove the blanket adult gate                         |
| `202607300003_enforce_optional_mfa_aal.sql` | `20260730130948`               | Enforce sufficient AAL for accounts with optional MFA |

Previously verified production properties:

- Adult confirmation is no longer required.
- `has_sufficient_aal()` exists.
- Nineteen restrictive MFA policies were present at verification time.
- Authenticated execution was allowed and anonymous execution denied for protected operations.
- Public profile/account deletion functions check AAL where required.
- No verified MFA factors existed at the time of that audit; this is historical operational state, not an invariant.

Always re-query live state before making a decision that depends on current counts or policies.

## Test and review evidence

| Evidence                    | Result                                                                                                                                                                |
| --------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Local `npm run check`       | Passed: lint, typecheck, 26 Vitest files / 92 tests, production build                                                                                                 |
| Fixture browser matrix      | 64 passed, 8 expected skips across Chromium, Mobile Chrome, Firefox, and WebKit                                                                                       |
| Real local Supabase journey | 1 passed in 19.9 seconds; covered magic link, onboarding, avatar, preferences, privacy, library, play logging, public profile, export, moderation, deletion, and cron |
| PR #7 pre-merge CI          | Run `30550067230`, all jobs passed                                                                                                                                    |
| Post-merge `master` CI      | Run `30550766382`, all jobs passed                                                                                                                                    |
| Final code review           | No remaining Critical or Important findings after the hydration-ref fix                                                                                               |

Do not quote these results as evidence for a later commit. Re-run the appropriate checks after any code, schema, dependency, or configuration change.

## Production smoke evidence

### Verified on the current production aliases after `dpl_5ak7iCozWwZRsmKwoYfpVy98MgyL`

- `/en/auth/sign-in` loaded with title `Sign in · BoardgameTaste`, heading `Sign in to BoardgameTaste`, and a Create profile link.
- `/en/auth/sign-up` loaded with title `Create profile · BoardgameTaste`, heading `Create your player profile`, no 18+ checkbox, and Terms/Privacy consent.
- `/en/auth/sign-in?error=invalid_or_expired` displayed: `This sign-in link has expired. Request a new one to continue.`
- Browser smoke on `/en/auth/sign-in` showed the password form, exactly one `Sign in` button, and visible Google, Facebook, and X buttons; Email link was absent.
- Browser smoke on `/en/auth/sign-up` showed `Create your player profile`, visible Google/Facebook/X buttons, Terms/Privacy consent after the confirm-password field, and no 18+ checkbox.
- Clicking Google while the production provider remained disabled stayed on BoardgameTaste and displayed the safe connected-account error; it did not expose Supabase's raw 400 JSON page.
- `/api/profiles/shinchan/share-card` returned HTTP 200 with `image/png` and 606,889 bytes on both `boardgame-taste.vercel.app` and `meeple-mate.vercel.app`; `/en/u/shinchan` returned HTTP 200 on both.
- A fresh read-only `/api/catalog/browse` request returned HTTP 200 with `cache: indexed`, 193 indexed games, `expanding: false`, and fetched timestamp `2026-08-03T01:17:32.406+00:00`; the response measured 195,361 UTF-8 bytes locally and took 3.6–5.7 seconds across two observations.
- `/api/catalog/search?q=Azul` returned HTTP 200 with 47 live title matches; this is separate from the 181-row persistent browse index.
- The earlier Discover browser smoke displayed `181 indexed games`; no new browser smoke was run in the Phase 0 continuation, so the UI count still needs a separate browser verification.
- `boardgame-taste.vercel.app` and `meeple-mate.vercel.app` both point to the new deployment. Shallow health returned HTTP 200. Deep health was skipped because `HEALTHCHECK_SECRET` was unavailable; protected maintenance was not invoked.

### Strong evidence from the immediately previous production release

The previous release passed the following, but these should be rechecked against the current SHA when closing a release gate:

- Shallow health: HTTP 200.
- Protected deep health: HTTP 200 with database dependency `ok`.
- Live BGG hot list: HTTP 200, 50 games, fresh cache, real image present.
- Unauthorized avatar and cron requests: HTTP 401.
- Unknown social-card route: HTTP 404.
- CSP, `nosniff`, referrer policy, frame protection, and HSTS were present.
- Twelve browser chunks were scanned with zero sensitive token/key patterns found.

The current release still needs a concise positive deep-health, protected-cron, and browser-bundle smoke if the next task is to close production evidence. The password journey with real owner-approved production credentials and email-delivery verification also remain owner gates. This release verification did not retrieve protected secrets, invoke maintenance, or create production data.

## Open owner and production gates

These are not ordinary coding checkboxes. An Agent may prepare instructions, tests, or configuration, but must not mark them complete without real evidence.

1. **Password auth journey:** Test production signup with a valid password, automatic session creation, existing-account sign-in, invalid credentials, and the confirmation-required fallback if enabled.
2. **Email delivery if confirmation is enabled:** Configure and verify a production-grade custom SMTP provider before relying on confirmation emails in public beta.
3. **Monitoring and alerts:** Connect uptime, deep health, 5xx, BGG failures, cron freshness, deletion failures, and moderation queue monitoring. Deliver a warning and a critical test alert to named primary and backup operators.
4. **Backup/restore drill:** Restore database and avatar lifecycle into an isolated project, measure RTO/RPO, run RLS/privacy/deletion checks, then destroy isolated credentials.
5. **Legal and operations:** Review Terms, Privacy Notice, retention, subprocessors, guardian/age posture, operator identities, secret ownership, and rotation with an appropriate reviewer.
6. **Manual accessibility:** Complete real Safari on macOS plus keyboard, screen reader, 200% zoom, 320 px, and reduced-motion journeys from the exact release candidate.
7. **Latest deployment operations smoke:** Recheck protected deep health and protected cron behavior. Do not trigger maintenance merely to produce evidence; use an explicitly authorized invocation or verify the next scheduled run at `03:00 UTC`.
8. **Real public profile/social PNG:** No suitable public/unlisted profile existed during the earlier production smoke. Test the current production route only with owner-approved production data.

## Next Agent: exact starting sequence

### 1. Establish repository truth

```powershell
git status --short --branch
git pull --ff-only origin master
git log -5 --oneline --decorate
```

If the tree is dirty, inspect the changes. They belong to the user unless proven otherwise; do not reset or discard them.

### 2. Query the knowledge graph before reading broadly

```powershell
graphify query "<the user's new task>"
```

Use focused alternatives when useful:

```powershell
graphify explain "authentication"
graphify path "sign-in-form.tsx" "magic-link"
```

Use `graphify-out/wiki/index.md` for broad navigation. Read `graphify-out/GRAPH_REPORT.md` only for an architecture-wide review or when a focused query is insufficient.

### 3. Read only the necessary source of truth

- Product scope/acceptance: `docs/PRD.md`
- Current roadmap: `docs/NEXT_DEVELOPMENT_ROADMAP.md`
- Implementation phases: `docs/IMPLEMENTATION_PLAN.md`
- Operations and release gates: `docs/OPERATIONS_RUNBOOK.md`
- UX expectations: `docs/UX_FLOWS_AND_WIREFRAMES.md`
- Architecture: `docs/architecture/ADR-001-modular-monolith.md` and `ADR-002-bgg-adapter-and-cache.md`

`docs/RELEASE_EVIDENCE_2026-07-30.md` contains useful historical evidence but its release identity is stale. Use this handoff's SHA/deployment table until a newer evidence file is created and independently verified.

### 4. Install and run the baseline only when needed

For code changes:

```powershell
npm ci
npm run check
npm run test:e2e
```

On Windows, use `npm.cmd` or `npx.cmd` if PowerShell execution policy blocks the `.ps1` shims.

For database/RLS/RPC/migration changes, also run:

```powershell
npx supabase start
npx supabase db reset
npx supabase db lint --local --level warning
npx supabase test db
npm.cmd run db:types
```

Then run the real local Supabase Playwright journey described in the Operations Runbook. Never point destructive tests at production.

For documentation-only changes, validate links/content and update Graphify; a full browser matrix is normally unnecessary unless the documentation describes newly claimed behavior.

### 5. Keep the graph and handoff current

After source changes:

```powershell
graphify update .
```

Update this file when release identity, delivered behavior, tests, production evidence, rollback target, or owner gates materially change. Prefer replacing stale facts over appending a long chronological diary.

## Production verification commands

These commands inspect state; adapt scope/account flags to the authenticated local CLI context.

```powershell
gh run view 30550766382
vercel alias ls --scope shiniji123s-projects
```

Production verification helper:

```powershell
node scripts/verify-production.mjs
```

The helper always runs shallow checks. Deep health requires `HEALTHCHECK_SECRET` to be injected from an approved secret manager into the current shell without printing it:

```powershell
$env:HEALTHCHECK_SECRET = "<retrieve securely; never paste into chat or commit>"
node scripts/verify-production.mjs
Remove-Item Env:HEALTHCHECK_SECRET
```

Do **not** set `RUN_PRODUCTION_MAINTENANCE=1` unless an operator explicitly intends and authorizes a maintenance invocation. A health check is not authorization for a state-changing cron job.

## Environment variable names — values intentionally omitted

Public configuration:

- `NEXT_PUBLIC_SITE_URL`
- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
- `NEXT_PUBLIC_SUPPORT_EMAIL`

Server-only secrets/configuration:

- `SUPABASE_SERVICE_ROLE_KEY`
- `BGG_APPLICATION_TOKEN`
- `RATE_LIMIT_SECRET`
- `CATALOG_DISCOVERY_CURSOR_SECRET`
- `CRON_SECRET`
- `HEALTHCHECK_SECRET`

There may be additional validated application configuration in the codebase. Inspect the environment schema and `.env.example` rather than guessing. Never request secret values in chat if the same task can be completed by asking the owner to set them directly in Vercel/Supabase.

## High-value file map

| Area                    | Start here                                                                                                                              |
| ----------------------- | --------------------------------------------------------------------------------------------------------------------------------------- |
| Locale behavior         | `src/i18n/index.ts` and route middleware/proxy configuration                                                                            |
| Sign in/create account  | `src/app/[locale]/auth/`, `src/app/api/auth/magic-link/route.ts`                                                                        |
| Auth server helpers     | `src/lib/supabase/auth.server.ts`                                                                                                       |
| MFA                     | `src/modules/auth/mfa.ts`, `src/components/mfa-settings.tsx`, migration `202607300003_enforce_optional_mfa_aal.sql`                     |
| Account state           | `src/modules/account/`, account provider/components discovered via Graphify                                                             |
| Avatar upload           | `src/components/avatar-uploader.tsx`, `src/app/api/me/avatar/route.ts`, private-avatar migration                                        |
| Public profiles         | `src/modules/profiles/public-profile.server.ts`, `src/components/profile-view.tsx`                                                      |
| BGG adapter             | `src/modules/catalog/bgg-production-adapter.server.ts`                                                                                  |
| BGG XML normalization   | `src/modules/catalog/bgg-xml-mapper.ts`                                                                                                 |
| Catalog cache/index     | `src/modules/catalog/supabase-cache.server.ts`, `src/modules/catalog/discovery-index.server.ts`, `src/modules/catalog/browse.server.ts` |
| Discovery UI/API        | `src/app/[locale]/discover/`, `src/app/api/catalog/`                                                                                    |
| Production verification | `scripts/verify-production.mjs`                                                                                                         |
| Database schema/tests   | `supabase/migrations/`, `supabase/tests/`                                                                                               |
| E2E                     | `tests/e2e/`                                                                                                                            |
| CI                      | `.github/workflows/`                                                                                                                    |

Use Graphify to get the exact provider/component path for account hydration rather than searching the entire tree.

## Known pitfalls

- A successful “email sent” screen does not prove the user can authenticate; default Supabase mail, redirect allowlists, expired or older links, and cookie callback behavior all need end-to-end verification.
- Do not combine sign-in and sign-up again just because both use email links. The user explicitly requested separate mental models and pages.
- Do not filter only an in-memory “popular 33 games” array. Discovery filters must query the indexed catalog and hydrate missing detail safely.
- Do not fetch BGG directly from client components. The token and retry/cache logic are server-only.
- BGG may return 202 while preparing data and may throttle with 429. Preserve bounded retry/backoff and stale-cache behavior.
- Do not blindly write an initial empty account snapshot before remote hydration completes.
- Do not assume optimistic play logging succeeded. Preserve server acknowledgement and conflict handling.
- Do not use production users or invoke maintenance as a convenient test fixture.
- Do not expose exact profile/account existence through auth responses.
- Do not claim that Playwright WebKit is the same as a real Safari/macOS accessibility pass.
- Vercel deployment readiness does not prove aliases point to that deployment; verify alias mapping separately.
- Supabase migration filenames in the repository and application versions shown by the hosted platform may differ; record both.

## Definition of done for the next implementation

Before handing work back:

1. The requested behavior is implemented without violating the invariants above.
2. Relevant unit/integration/E2E/database tests are added or updated.
3. `npm run check` passes for code changes; relevant Playwright and Supabase checks pass in proportion to risk.
4. Public responses, metadata, images, bundles, and logs contain no private data or server secrets.
5. Accessibility covers keyboard, focus, labels, errors, reduced motion, responsive layout, and meaningful image alternatives.
6. BGG calls remain attributed, cached, bounded, server-only, and fixture-backed in tests.
7. Applied migrations are untouched; schema changes use a new forward migration and regenerated types.
8. `graphify update .` has been run after source changes.
9. Git diff is reviewed for unrelated user work and secret leakage.
10. This handoff is updated if any release identity, production state, test evidence, rollback target, or owner gate changed.
11. Push/deploy/external configuration is performed only when authorized by the current request, then verified and recorded with exact SHA/deployment evidence.

## Recommended priority when no narrower task is supplied

1. Configure and verify custom SMTP with the owner; then run separate newest-link sign-up and sign-in production journeys.
2. Complete the current-deployment deep-health/security-header/bundle smoke in small, non-secret-printing steps.
3. Establish monitoring with primary and backup alert recipients and test both warning and critical delivery.
4. Run an isolated database/avatar restore drill and document RTO/RPO.
5. Complete real Safari and assistive-technology verification.
6. Perform owner-approved public profile/social-PNG production smoke.
7. Only after P0 evidence is complete, continue lower-priority product polish from `docs/NEXT_DEVELOPMENT_ROADMAP.md`.

## Continuation update — 2026-08-02

- Repository verification for this continuation: `master` is at `ef0291659f984b005b922e26a1c8a0c75675d7fb`, `git pull --ff-only origin master` was up to date, and `HEAD` matches `origin/master`; the OAuth UI/preflight follow-up, docs, Graphify outputs, and handoff evidence are uncommitted. Graphify was queried before focused verification.
- The owner-authorized production deployment completed from the local working tree: Vercel deployment `dpl_AFpy4YK5KwavA592hogZGABgWmSD` is READY and both `boardgame-taste.vercel.app` and `meeple-mate.vercel.app` map to it. No additional push or merge was performed. Local release check passed.
- The live browse endpoint returned 181 indexed BGG records with `cache: indexed`; the Discover UI displays `181 indexed games`. The live `Azul` title search returned 47 matches. A title search does not automatically add all matches to the browse total, and the UI now explains that the persistent index is bounded and growing. This is an intentional bounded-index tradeoff, not a language/runtime limitation.
- Auth-delivery follow-up is local and unreleased: password signup now returns a safe error when Supabase rejects signup or returns no user, rather than falsely showing the confirmation screen; the confirmation screen can request another email through the rate-limited `/api/auth/resend-confirmation` route; and auth copy has a regression check against mojibake.
- Fresh production browser verification after the owner's screenshots shows password sign-in plus Google, Facebook, and X options; Email link remains absent. With the current Supabase provider configuration, a Google click is safely handled in-app because the provider is disabled; the raw Supabase error page is no longer exposed.
- Implemented password authentication with server-side Supabase Auth, rate limiting, uppercase/lowercase/number validation, consent metadata, automatic callback routing, and privacy-preserving generic signup failures. The runtime exposes password auth plus optional connected-account buttons; Email link remains unavailable as a runtime method.
- Restored Google, Facebook, and X entry points using the existing OAuth route, initially mapping X to Supabase's legacy `twitter` provider. The OAuth route now performs a bounded read-only provider availability probe so disabled or incomplete providers produce an in-app generic error instead of a raw Supabase page. The 2026-08-03 continuation corrects X to Supabase's `x` OAuth 2.0 provider; actual provider login still requires owner-configured Supabase credentials and redirect allowlists.
- Fixed the profile social-card failure path by normalizing private WebP avatars to PNG, materializing the ImageResponse before returning it, and retrying with initials/text when an image cannot be rendered. After deployment, `/api/profiles/shinchan/share-card` returns HTTP 200 with `image/png` on both production aliases; the public profile also returns HTTP 200.
- Updated `docs/AUTH_PROVIDER_SETUP.md` for password and optional connected-account behavior. Added regression coverage for password auth, consent placement, visible OAuth controls, safe provider-unavailable handling, callback sessions, WebP card rendering, and catalog copy behavior.
- Fresh evidence after the changes: targeted OAuth tests passed 3/3; `npm.cmd run check` passed (lint, typecheck, 27 Vitest files / 97 tests, production build); production browser smoke verified visible OAuth controls, consent order, and safe disabled-provider handling; `graphify update .` rebuilt the graph to 606 nodes / 1,062 edges across 60 communities.
- Catalog wording now distinguishes the 181-row persistent browse index from the live title-search response capped at 50 matches. Only the first 12 search details may be saved or refreshed in the index; searching Azul does not automatically add all 50 results to the browse total.
- This release did not change Supabase/provider configuration, did not create production test data, and did not invoke maintenance.
- The earlier auth-delivery follow-up passed targeted auth tests (7/7) and was included in `ef02916`; the current OAuth follow-up was deployed from the authorized local working tree without changing Supabase provider configuration.
- Post-deployment verification did not retrieve protected secrets or create production test data. Deep health and protected-cron evidence therefore remain owner/operator gates; maintenance was intentionally not invoked. Real email delivery still requires owner-configured SMTP or intentionally disabled Supabase email confirmation.

## Continuation update — 2026-08-03

- Repository verification: `master` and `origin/master` are at `6cb2cfe63fc196de9795318f7a205fc1d4aca256`; `git pull --ff-only origin master` was up to date. The working tree was clean. Graphify was queried before focused source inspection.
- Live, read-only provider probes returned HTTP 302 for Google, Facebook, and X OAuth 2.0 (`x`), while the legacy `twitter` provider returned HTTP 400. This confirms why the deployed X button was unavailable: the local UI was still converting X to `twitter`.
- Corrected the runtime and API schema to send `x`, updated the OAuth regression test and provider setup documentation, and upgraded `@supabase/supabase-js`/`@supabase/auth-js` to `2.111.0`, whose provider type includes X OAuth 2.0.
- The Google consent screenshot's Supabase project name is external Google OAuth branding. It must be changed in Google Cloud's Auth Platform > Branding (app name/logo/homepage/privacy/terms); no external provider configuration was changed by this continuation. Google may still localize its consent text according to the user's Google account/browser.
- Verification: targeted OAuth tests passed 3/3; `npm.cmd run check` passed (lint, typecheck, 27 Vitest files / 97 tests, production build); `graphify update .` rebuilt 606 nodes / 1,062 edges across 59 communities.
- Vercel deployment `dpl_5ak7iCozWwZRsmKwoYfpVy98MgyL` completed successfully from `6cb2cfe`. Both `https://boardgame-taste.vercel.app` and `https://meeple-mate.vercel.app` were explicitly aliased to the new deployment after the CLI's default aliases did not move them automatically.
- Post-deployment smoke returned HTTP 200 for both production sign-in pages. The production OAuth preflight returned `200 / redirect` for `x` and Google; the legacy `twitter` value is rejected with `AUTH_INPUT_INVALID` by design.
- This continuation did not change Supabase/Google/X provider configuration, create production test data, or invoke maintenance. No new push or merge was needed because the owner-provided `6cb2cfe` was already on `origin/master`.

## Continuation update — 2026-08-03 (Phase 0 full-catalog feasibility spike)

- Repository truth was re-established with `git status --short --branch`, `git pull --ff-only origin master`, and `git log -5`: `master` and `origin/master` remain at `6cb2cfe63fc196de9795318f7a205fc1d4aca256`. Existing user-owned documentation and Graphify changes were preserved.
- Graphify was queried before focused source inspection. After the spike files were added, `graphify update .` completed successfully with 642 nodes, 1,128 edges, and 60 communities.
- The official BGG CSV contract was rechecked: BGG identifies `bg_ranks` as the preferred source for all game names, IDs, ranks, and average ratings; an approved application and `Authorization: Bearer` token are required for the all-games CSV. The local shell did not have `BGG_APPLICATION_TOKEN`, and an unauthenticated `HEAD` returned HTTP 403. No token was read, printed, stored, or requested in chat.
- Added a read-only streaming feasibility inspector at `scripts/inspect-bgg-catalog-dump.mjs`, a synthetic CSV fixture, a 3-test Node test suite, and `docs/BGG_CATALOG_FEASIBILITY_SPIKE_2026-08-03_EN.md`. The tool supports a local file or the official URL, enforces a byte limit, records SHA-256, reports actual headers/mapping, validates duplicate/invalid IDs and rank/rating coverage, and estimates only the proposed lightweight heap plus two B-tree indexes. It does not write to Supabase, schedule a job, or commit dump contents.
- Verification passed locally: `npm.cmd run test:catalog-spike` (3/3), `npm.cmd run lint`, and `npm.cmd run check` (lint, typecheck, 27 Vitest files / 97 tests, production build).
- A fresh read-only production browse baseline returned 193 indexed games, `cache: indexed`, `expanding: false`, and a 195,361-byte UTF-8 response measured locally. Shallow health returned HTTP 200; deep health remained skipped without `HEALTHCHECK_SECRET`, and maintenance was not invoked. Canonical and compatibility aliases still point to the `dpl_5ak7iCozWwZRsmKwoYfpVy98MgyL` deployment.
- Current external CI evidence supersedes the older “all jobs passed” summary for this SHA: run `30773001568` failed before tests because `npm ci` detected the lockfile was missing `@emnapi/runtime@1.11.3`, `@emnapi/core@1.11.3`, and `@emnapi/wasi-threads@1.2.3`. This is a separate release blocker and was not changed in the Phase 0 spike.
- Repaired the lockfile locally by adding those optional `@emnapi` entries. Exact `npm ci --no-audit --no-fund` completed successfully with install scripts enabled, and the full local check passed afterward. The remote run `30773001568` remains failed until an authorized push or pull request triggers a new CI run; no push was performed.
- Phase 0 evidence is now complete as a read-only feasibility gate. The owner supplied a real BGG `bg_ranks` download, and the redacted report records the headers/schema, row count, checksum, ranked and unranked coverage, and lightweight capacity estimate. This does not authorize a production migration, importer, cron, or claim of full-catalog production coverage by itself.

## Verification update — 2026-08-04

- The lockfile repair was verified from a clean install path: `npm.cmd ci --no-audit --no-fund` completed with install scripts enabled, and `npm.cmd run check` exited 0 (lint, typecheck, 27 Vitest files / 97 tests, and the production build). The feasibility regression suite remains green at 3/3, and `git diff --check` reports no whitespace errors.
- Read-only external verification remains unchanged in substance: `master` and `origin/master` still point to `6cb2cfe63fc196de9795318f7a205fc1d4aca256`; GitHub Actions still shows run `30773001568` as the latest failed run for that SHA because it predates the local lockfile repair; no push or pull request was made.
- `node scripts/verify-production.mjs` observed shallow production health HTTP 200 at `2026-08-03T19:43:33.220Z`. Deep health was skipped because `HEALTHCHECK_SECRET` was unavailable, and protected maintenance was skipped because `RUN_PRODUCTION_MAINTENANCE` was not set. No production write, migration, test data, configuration change, or maintenance invocation occurred.
- The next safe gate is Phase 1 schema/API design review based on the real dump evidence. Production migration, importer, cron, and `/api/catalog/browse` changes remain intentionally unexecuted until that design is reviewed.

## Actual BGG dump evidence — 2026-08-04

- The approved token returned HTTP 200 for the small `xmlapi2/thing?id=1` probe. The token-bearing `bg_ranks` URL still returned HTTP 403, so the owner used the approved logged-in BGG browser download. The token was not read, printed, stored, or committed; the dump remains outside the repository.
- The real file `boardgames_ranks.csv` has 11,236,448 source/CSV bytes and SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`. Headers include `id`, `name`, `yearpublished`, `rank`, `bayesaverage`, `average`, `usersrated`, `is_expansion`, and category-rank columns.
- Inspection found 179,619 rows, all valid and distinct, with zero invalid rows and zero duplicate rows; ID range is 1–476,171. Ranked/unranked coverage is 31,059 / 148,560, and all 179,619 rows have a numeric `average` value.
- The inspector initially did not recognize the real `average` header, so the rating alias and regression test were corrected. `npm.cmd run test:catalog-spike` now passes 4/4, and the re-inspection maps average rating to `average` correctly. Graphify was updated afterward to 642 nodes, 1,128 edges, and 60 communities.
- After the alias/ADR/documentation changes, `npm.cmd run check` exited 0: lint, typecheck, 27 Vitest files / 97 tests, and the production build all passed.
- The lightweight estimate is 44,136,694 bytes (about 44.14 MB decimal) under the documented rough assumptions; it excludes trigram indexes, TOAST, replicas, WAL, and Supabase platform overhead. The sample also exposes `yearpublished`, `bayesaverage`, `usersrated`, `is_expansion`, and category-specific ranks for the Phase 1 field-selection decision.

## Continuation update — 2026-08-04 (Phase 1 groundwork)

- Repository truth was re-verified: `master` and `origin/master` remain at `6cb2cfe63fc196de9795318f7a205fc1d4aca256`, `git pull --ff-only origin master` is up to date, and the existing dirty worktree was preserved. Read-only production health remains shallow HTTP 200; deep health and maintenance remain skipped without protected secrets. The latest remote CI run remains the old pre-lockfile-repair failure `30773001568`; no push or deployment was made.
- Added the local-only Phase 1 migration draft `supabase/migrations/202608040001_bgg_catalog_snapshots.sql`. It separates immutable snapshot evidence and lightweight `bgg_id`/name/rank/average rows from `public.games`, adds staging/active/retired lifecycle states, indexes, RLS/privilege boundaries, a shrink guard, and an atomic activation RPC. The migration was not applied.
- Added `scripts/import-bgg-catalog-snapshot.mjs`. It defaults to dry-run, streams CSV rows into a temporary bounded JSONL staging file, validates minimum rows, invalid ratio, duplicate IDs, optional SHA-256, and uses `--apply` as the only Supabase-write gate. The real dump dry-run passed with 179,619 valid rows, zero duplicates, and the recorded SHA-256; no service-role credentials were used.
- Added the Phase 2 discovery contract and deterministic catalog-name normalization with regression tests. The contract caps pages at 48, keeps cursor/snapshot/detail freshness/coverage explicit, and does not change existing production routes yet.
- Extended the local migration draft with import-duration and additions/updates/retirements metrics, an active-checksum idempotency guard, and a service-role-only `restore_bgg_catalog_snapshot` rollback RPC. Added `supabase/tests/bgg_catalog_snapshots.test.sql` with 21 pgTAP assertions covering activation, metrics, shrink rejection, rollback, idempotency, and raw-table access.
- Verification after the Phase 1 groundwork: `node --test` importer/spike suites passed 7/7, the real-dump dry-run passed, formatting and `git diff --check` passed, `npm.cmd run check` passed lint, typecheck, 29 Vitest files / 102 tests, and production build. `graphify update .` rebuilt the graph to 661 nodes, 1,167 edges, and 64 communities. `node_modules/.bin/supabase.cmd` reports CLI 2.109.1; `db lint --local` was attempted read-only but could not connect because Docker/local Postgres is unavailable.
- Remaining Phase 1 gates are intentionally local: run the migration and 21 pgTAP assertions against local Supabase, prove the importer `--apply` path in a disposable local database, resolve the server-side `bg_ranks` 403 path, then add typed repository/route integration. Do not run `--apply`, schedule cron, migrate production, or change `/api/catalog/browse` yet.

## Local Phase 1 rehearsal — 2026-08-04

- Docker Desktop and Supabase CLI `2.109.1` were started for the local project only. The draft migration applied cleanly; `db lint --local --level warning` reported no schema errors.
- `supabase test db` passed both suites: 127/127 pgTAP assertions, including all 21 catalog snapshot assertions for activation metrics, shrink rejection, rollback, idempotency, and raw-table access.
- The real outside-repository dump was imported through the local-only `--apply` path: 179,619 valid rows, zero duplicates, checksum `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`, active item count 179,619, and `added_row_count = 179619`.
- Repeating the same local `--apply` returned `already-active` for the existing snapshot and did not create a second active snapshot. Generated database types now include the local catalog tables/RPCs; no production credentials were used or printed.
- `npm.cmd run check` passed after type generation: lint, typecheck, 29 Vitest files / 102 tests, and production build. The server-side BGG `bg_ranks` 403 path and production authorization/review remain open; no linked/production migration, import, cron, deploy, or route change occurred.

## Continuation update — 2026-08-04 (P0 repeatability and Phase 1 hardening)

- Starting-sequence truth was re-verified without a pull or cleanup: `master`, local `HEAD`, `origin/master`, and the remote `refs/heads/master` all point to `03a2e2a170b00230a885e0f4fd59906783121b70` (`phase 0`). The worktree has no staged paths and retains the user-owned Phase 1 and Graphify changes listed below.
- Graphify was queried before focused source inspection. After the hardening changes, `graphify update .` completed with 666 nodes, 1,172 edges, and 65 communities.
- GitHub Actions run [30857774944](https://github.com/anucha143/boardgame-taste/actions/runs/30857774944) is still failed at the clean Linux `npm ci` step; the run reports missing `@emnapi/runtime@1.11.3` and did not reach tests. No push or pull request was made to trigger a new run.
- The original populated-database baseline reproduced the known isolation defect: with the real local active snapshot present, `supabase test db` initially failed 15 of 21 catalog assertions. The pgTAP fixture now retires any pre-existing active row only inside its transaction and rolls it back. Two consecutive populated-state runs passed all 127/127 assertions, and the active snapshot after each run remained `32d21d6c-27a6-48b5-9893-b3a2f310bb7a`, 179,619 rows, SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`.
- A separate fresh disposable local Supabase database with zero active snapshots also passed 127/127; querying it after rollback returned `active_count = 0`. Its containers were stopped with `--no-backup`; the populated local rehearsal environment was not reset or destroyed.
- Clean-Linux dependency evidence is now reproducible. `node:24.10.0-bookworm` with npm 11.6.1 passed `npm ci`; `node:24-bookworm` with npm 11.17.0 reproduced the CI failure. npm 11.17.0 generated the exact `@emnapi/runtime@1.11.3` entry required by `@img/sharp-wasm32@0.35.3`; a minimal lockfile change and then a fresh copy of the repository both passed Linux `npm ci` (531 packages). CI now pins Node 24.10.0, npm 11.17.0, Supabase CLI 2.109.1, and the verified `supabase/setup-cli` v2 commit.
- Generated database types are reproducible through `npm.cmd run db:types` / `scripts/generate-database-types.mjs` with local Supabase CLI 2.109.1. The reviewable diff is 144 schema lines only; unrelated generator-format churn was removed. CI uses the same helper before its generated-type diff check.
- Phase 1 hardening added importer regression coverage for parse, partial-batch upload, and activation failures. Each test verifies failed-state recording and temporary JSONL cleanup. JavaScript and TypeScript catalog-name normalization now share `tests/fixtures/catalog-name.golden.json`. ADR-004 records concurrent activation behavior, review retention for staging/failed/retired snapshots, and the absence of automatic purge until a future forward-only migration is reviewed.
- Final local verification: `npm.cmd run test:catalog-spike` 4/4; `npm.cmd run test:catalog-import` 7/7; real outside-repository CSV dry run 179,619/179,619 valid, zero duplicates, expected SHA; `npm.cmd run check` passed lint, typecheck, 29 Vitest files / 101 tests, and production build; local schema lint passed; `supabase test db` passed 127/127.
- The latest read-only production check observed shallow health HTTP 200 at `2026-08-04T00:35:31.448Z`. Deep health was skipped because `HEALTHCHECK_SECRET` was unavailable, and protected maintenance was skipped because `RUN_PRODUCTION_MAINTENANCE` was not set. No production migration, import, cron, test data, configuration change, deployment, or push was performed.
- Dirty paths at this handoff (none staged): modified `.github/workflows/ci.yml`, `docs/AGENT_HANDOFF_2026-08-02.md`, `docs/BGG_FULL_CATALOG_AND_DISCOVERY_PLAN_2026-08-03_EN.md`, `docs/architecture/ADR-004-bgg-full-catalog-snapshot-and-discovery-index.md`, `graphify-out/GRAPH_REPORT.md`, `graphify-out/graph.html`, `graphify-out/graph.json`, `graphify-out/manifest.json`, `package-lock.json`, `package.json`, `scripts/inspect-bgg-catalog-dump.mjs`, and `src/types/database.generated.ts`; untracked `docs/BGG_CATALOG_NEXT_AGENT_EXECUTION_PLAN_2026-08-04.md`, `graphify-out/cache/ast/*.json` (generated), `scripts/generate-database-types.mjs`, `scripts/import-bgg-catalog-snapshot.mjs`, `scripts/import-bgg-catalog-snapshot.test.mjs`, `src/modules/catalog/catalog-name.test.ts`, `src/modules/catalog/catalog-name.ts`, `src/modules/catalog/discovery-contract.test.ts`, `src/modules/catalog/discovery-contract.ts`, `supabase/migrations/202608040001_bgg_catalog_snapshots.sql`, `supabase/tests/bgg_catalog_snapshots.test.sql`, and `tests/fixtures/catalog-name.golden.json`.
- Phase 1 is complete for local rehearsal and review. The next safe item is Phase 2 discovery API work; the exact first command for the next agent is `graphify query "How should the bounded catalog discovery contract map to a server-only repository and /api/catalog/discover while preserving the existing browse/detail cache and RLS boundaries?" --budget 5000`. Production schema/import/cron work remains blocked on the authorized server-side BGG `bg_ranks` delivery path and explicit owner approval.

## Continuation update — 2026-08-04 (P0 concurrency remediation)

- Repository truth was re-verified before this change: `master`, local `HEAD`, `origin/master`, and remote `refs/heads/master` all point to `dbd1762ae0c8a4508900bea8607f3517a4d31889` (`Phase 1`). The worktree was clean at the start; the remediation changes below are now local and unstaged. No push, production migration, import, cron, deployment, or production mutation was performed.
- Graphify was queried before focused inspection. The reviewed lifecycle path is `supabase/migrations/202608040001_bgg_catalog_snapshots.sql` plus the importer/pgTAP test boundary. After the remediation changes and E2E cleanup helper, `graphify update .` completed with 685 nodes, 1,193 edges, and 67 communities.
- Both `public.activate_bgg_catalog_snapshot` and `public.restore_bgg_catalog_snapshot` now acquire the same fixed, fully qualified transaction-scoped advisory lock `pg_catalog.pg_advisory_xact_lock(20260804, 1)` before candidate/current-active reads. Existing candidate row locks and the single-active partial unique index remain defense in depth.
- Added `tests/integration/catalog-lifecycle-concurrency.test.mjs` and the `pg` dev dependency. The test uses four independent PostgreSQL sessions, explicitly waits for an ungranted advisory lock in `pg_locks`, and covers complete activation ordering, shrink rejection with retained staging evidence, and activation-versus-restore ordering. It passed three consecutive times against the clean disposable Supabase database on port `55432`; each scenario ended with exactly one active snapshot and consistent predecessor/metric metadata.
- The same disposable database passed `npm`-equivalent local schema lint and `supabase test db`: no schema errors and 127/127 pgTAP assertions after the new migration. The populated local rehearsal passed `npm.cmd run db:lint` and `npm.cmd run db:test` twice; active snapshot `32d21d6c-27a6-48b5-9893-b3a2f310bb7a`, 179,619 rows, and SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9` were identical before and after.
- Added `db:lint`, `db:test`, and `test:catalog-concurrency` package scripts. The generated-type helper now resolves the project-local `node_modules/.bin/supabase(.cmd)` on every platform; direct helper execution and two consecutive `npm.cmd run db:types` runs passed, with the final generated-type diff exit code 0. CI now uses the package-script commands and runs the concurrency regression.
- The lockfile was regenerated with npm 11.17.0 after adding `pg`; a fresh Linux Node 24.10.0/npm 11.17.0 copy completed `npm ci` (545 packages). npm reported only the reviewed non-fatal `unrs-resolver@1.12.2` postinstall approval warning. The local Windows `npm.cmd run check` passed lint, typecheck, 29 Vitest files/101 tests, and production build. The Docker Linux default Vitest run was resource-limited by worker-start timeouts after most tests passed; this is separate from the lockfile result and needs a GitHub runner confirmation.
- Read-only GitHub verification found CI run [30870558162](https://github.com/anucha143/boardgame-taste/actions/runs/30870558162) for the current remote Phase 1 commit failed in the existing Supabase E2E test because `getByLabel("Password")` matched both signup password fields. The local selector was narrowed to `#sign-up-password`; this fix and the concurrency remediation are not pushed, so no fresh remote evidence exists yet.
- The Supabase E2E flow was then made deterministic for both auto-confirm and email-confirm local auth modes: it handles the confirmation state with the localhost service-role client, signs in through `#sign-in-password`, and uses a polling assertion for the in-place confirmation UI. Its cleanup now removes only marker reports and moderation-dismiss audit rows tied to their report IDs before and after the run. The targeted local Chromium journey passed 1/1 in about 57 seconds; marker report/audit counts were both zero afterward. This test remains localhost-only and does not touch production.
- The RLS pgTAP taxonomy fixtures now use namespaced `RLS ...` labels so the populated local catalog cannot satisfy or collide with fixture lookups. After the E2E run, the populated `npm.cmd run db:test` suite passed 127/127 twice again, and the active snapshot remained unchanged.
- Read-only production verification at `2026-08-04T03:42:33.946Z` returned shallow health HTTP 200. Deep health was skipped because `HEALTHCHECK_SECRET` was unavailable; protected maintenance was skipped because `RUN_PRODUCTION_MAINTENANCE` was not set. No production write occurred.
- ADR-004 and the remediation plan now describe the shared advisory lock, verified multi-session behavior, and standardized commands. The remediation is split into commits `64c08ed`, `82fbc87`, and `f487c03` on [PR #8](https://github.com/anucha143/boardgame-taste/pull/8). Fresh GitHub Actions run [30875858359](https://github.com/anucha143/boardgame-taste/actions/runs/30875858359) passed the `quality`, `browser`, and `supabase` jobs. Plan 2 may begin after normal PR/merge coordination; no production operation is implied or authorized.

## Continuation update — 2026-08-04 (Plan 2 discovery API slice)

- Entry gates were reverified before implementation: branch `codex/bgg-catalog-phase1-hardening` is at local `HEAD 7ff347dd7794fe2178522a6437e4105556365271`, tracking the same remote branch; `origin/master` and `refs/heads/master` remain `dbd1762ae0c8a4508900bea8607f3517a4d31889`. No pull, push, merge, deployment, or cleanup was performed.
- The owner-provided fresh CI evidence remains current: [run 30876239712](https://github.com/anucha143/boardgame-taste/actions/runs/30876239712) is successful for the exact `7ff347dd` head. `quality`, `browser`, and `supabase` jobs passed, including clean `npm ci`, `npm run check`, `db:lint`, `db:test`, generated types, concurrency regression, and the real local-Supabase browser journey.
- Graphify was queried before focused work and refreshed afterward with `graphify update .`; the updated graph has 726 nodes, 1,264 edges, and 63 communities. The new route/repository/cursor files are represented in the discovery community.
- Added the bounded Phase 2 contract and canonical normalization in `src/modules/catalog/discovery-contract.ts`. It accepts bounded query, sort, page size, cursor, players, duration, complexity, type, category, and mechanic filters; the response keeps snapshot time, hydration freshness, coverage, page metadata, and request ID explicit.
- Added `src/modules/catalog/discovery-cursor.server.ts`. Cursors encode the snapshot UUID, query fingerprint, result/detail counts, freshness, selected sort, and all deterministic keyset position values. New requests use the active snapshot; a valid cursor may continue against its active/retired snapshot, while a changed query or malformed cursor is rejected.
- Added the local-only forward migration `supabase/migrations/202608040002_bgg_catalog_discovery.sql` and regenerated `src/types/database.generated.ts`. `public.discover_bgg_catalog` performs exact, normalized-prefix, and measured trigram title matching; deterministic relevance/rank/rating/name/year/complexity ordering; cursor filtering; optional hydrated `games`/taxonomy joins; and bounded metadata filters. The raw snapshot tables remain service-role-only, and the RPC is explicitly executable only by `service_role`.
- Added `src/modules/catalog/discovery-repository.server.ts` with a server-only Supabase implementation and a fixture-mode demo implementation. Missing hydrated `games` rows remain discoverable, while metadata-filtered responses identify `hydrated-subset` coverage. Existing `/api/catalog/search`, `/api/catalog/browse`, detail routes, and Discover UI were not replaced in this slice.
- Added `/api/catalog/discover` with strict query validation, a 60-per-minute rate-limit bucket, request IDs, safe 400/429/503 responses, public snapshot cache headers, non-raw-query telemetry, and no service-role exposure. Added unit coverage for contract normalization, cursor integrity/fingerprint behavior, demo pagination/filtering, inactive-snapshot rejection, route errors, rate limits, and safe failure messages.
- Local verification is green on the populated local Supabase rehearsal: `npm.cmd run db:test` passed 139/139 pgTAP tests; `npm.cmd run test` passed 32 files / 114 tests; `npm.cmd run typecheck`, `npm.cmd run lint -- --no-cache`, and `npm.cmd run build` passed. Targeted Prettier checks for all Plan 2 TypeScript files passed. The repository-wide `format:check` still reports the pre-existing 522-file formatting baseline, including generated/Graphify and older source files; it was not used as a Plan 2 pass criterion.
- Full-size local query evidence is current for active snapshot `32d21d6c-27a6-48b5-9893-b3a2f310bb7a`: 179,619 rows, SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`. An `azul` explain plan used both the `(snapshot_id, normalized_name)` prefix index and the trigram index; the direct indexed query and title RPC were about 6 ms. After moving taxonomy aggregation behind the materialized page, empty-query RPC timings across all six sorts were 208–301 ms, and the active snapshot was unchanged after tests.
- The final read-only production check observed shallow health HTTP 200 at `2026-08-04T04:42:30.605Z`. Deep health was skipped because `HEALTHCHECK_SECRET` was unavailable, and maintenance was skipped because `RUN_PRODUCTION_MAINTENANCE` was not set; the verifier therefore exits non-zero for the expected skipped deep check. No production schema migration, catalog import, cron, test data, configuration change, deployment, or route switch was performed.
- The next safe item is the remaining Phase 2 verification: exercise the Supabase repository/route against the populated local snapshot for every sort/null-order combination, deep cursor continuity and latency, and a real local HTTP integration path. Only after that gate should the Discover client migrate to URL-driven paginated queries (Phase 3). The exact first command is `graphify query "How should the discovery repository and /api/catalog/discover be integration-tested against the active 179,619-row snapshot for every sort, deep cursors, and hydrated coverage before migrating Discover UI?" --budget 5000`.

## Continuation update — 2026-08-05 (Plan 2 review remediation)

- Entry state was reverified before and after the remediation work. Branch `codex/bgg-catalog-phase1-hardening`, local `HEAD`, and its upstream branch remain `435eb2ca079ef56af6525066161b0dc9ed686362`; PR #8 is open and clean. The working tree contains the uncommitted Plan 2 remediation, documentation, generated database types, the local verification harness, and refreshed Graphify output. The existing successful CI run `30956413111` is green for the old exact `435eb2c` commit; it is not fresh CI for these uncommitted changes. No commit, push, merge, deployment, or production operation was performed.
- The required Graphify query was run before focused inspection, and `graphify update .` was run after source changes; the current graph rebuild reports 749 nodes, 1,308 edges, and 66 communities. The discovery cursor, repository, RPC, route telemetry, and local harness are represented in the refreshed graph.
- The linked remote migration list was rechecked. Local-only `202608040001` and `202608040002` are not applied remotely; the hosted project reports `20260729171954`, `20260730130901`, and `20260730130948` without local filename matches. Therefore `202608040002_bgg_catalog_discovery.sql` was amended in place as an unshipped local migration, rather than adding a corrective migration. No linked/preview/staging/production migration was applied.
- Discovery cursors now use version 2 HMAC-SHA256 envelopes over the canonical payload and the domain `boardgame-taste:catalog-discovery:v2`. The server-only `CATALOG_DISCOVERY_CURSOR_SECRET` must contain at least 32 bytes; the bounded lifetime is 900 seconds; signatures use timing-safe comparison; noncanonical, forged, expired, query-mismatched, snapshot-substituted, and legacy v1 cursors are rejected with the safe existing 400 path. Fixture mode has only a fixture fallback; Supabase mode fails closed without the owner-configured secret. A valid unexpired cursor may continue on an active or retired immutable snapshot, while a new request selects only the active snapshot.
- The discovery RPC now has an explicit `p_include_metadata` branch. First pages compute authoritative metadata; cursor pages reuse authenticated cursor metadata, request `limit + 1`, and skip the full-result metadata recount. Repository results carry server-internal snapshot UUID, first/cursor page type, and immutable-snapshot cache strategy. Route telemetry records snapshot UUID, snapshot time, page type, duration, sort/page size, result count, and query length without raw search text or cursor secrets; failure logs use safe error codes.
- Correctness coverage now includes duplicate ranks/ratings/normalized names, null and sentinel sort boundaries, complete order and cursor continuity for all six sorts, expansion/type and nullable-rating behavior, empty pages, cursor auth/expiry/fingerprint/retired-snapshot policy, RPC authorization, and public telemetry redaction. The local database suite passes 155/155 pgTAP tests; targeted discovery tests pass 17/17; the full code check passes with a process-only random cursor secret injected (`lint`, typecheck, 32 Vitest files / 119 tests, and production build); serial `db:lint` passes.
- The repeatable local-only harness `scripts/verify-catalog-discovery-local.mjs` exercised the real HTTP route against the populated local Supabase snapshot: 56 requests across all six sorts, five cursor pages, title exact/prefix/fuzzy/no-result searches, hydrated filters, rank/year/complexity null boundaries, payload/log checks, and rate-limit-safe request volume. The latest run passed with title-search p95 256.16 ms, hydrated-filter p95 87.36 ms, and the highest 24-item deep-browse p95 374.26 ms. Warm `EXPLAIN (ANALYZE, BUFFERS)` evidence covered title matching, all six first-page sort families, filters, and deep rank/complexity cursor calls; the outer function scan does not expose nested PL/pgSQL plans, and local `auto_explain` loading was unavailable.
- Snapshot integrity remained exact before and after the latest harness run: active snapshot `32d21d6c-27a6-48b5-9893-b3a2f310bb7a`, 179,619 rows/valid rows, SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`, imported/activated `2026-08-03 22:40:39.526064+00`, 148,560 unranked rows, and 4,814 duplicate normalized-name groups.
- The latest read-only production verification observed shallow health HTTP 200 at `2026-08-04T23:31:03.289Z`. Deep health was skipped because `HEALTHCHECK_SECRET` was unavailable, and protected maintenance was skipped because `RUN_PRODUCTION_MAINTENANCE` was not enabled; no production schema, import, environment, cron, deployment, or route change occurred.
- The remaining release gate is owner/repository coordination: configure `CATALOG_DISCOVERY_CURSOR_SECRET` in the server-only local/CI/deployment environments, review the dirty diff, create the requested reviewable commit, push it, and obtain fresh green CI for that exact SHA. Do not start Phase 3 Discover UI work, apply the migration, import the catalog, or deploy until that gate is explicitly authorized and all evidence is accepted.

## Continuation update — 2026-08-09 (Plan 2 final review remediation)

- Entry state was reverified rather than inferred from the older continuation. Branch `codex/bgg-catalog-phase1-hardening`, local `HEAD`, upstream, and remote head were `3a22ed3b63bdb095da5b529352caeba07e03a2b4`; `origin/master` remained `dbd1762ae0c8a4508900bea8607f3517a4d31889`. PR #8 was open. Exact-head GitHub Actions run `31318882978` failed only in the real Supabase browser journey because CI selected `APP_DATA_MODE=supabase` without defining `CATALOG_DISCOVERY_CURSOR_SECRET`; quality and ordinary browser jobs passed.
- Read-only external checks confirmed the two local catalog migrations (`202608040001`, `202608040002`) are still not applied to the linked hosted Supabase project. Production shallow health returned HTTP 200. No production migration, catalog import, environment change, deployment, or maintenance operation was performed.
- CI now generates a process-only 32-byte catalog cursor secret before its Supabase browser journey. Cursor-page responses are `private, no-store`; first pages retain bounded shared caching; rejected cursors are `no-store` and produce redacted telemetry without logging query text or cursor contents.
- The local full-snapshot verifier no longer derives its expected IDs through the discovery RPC under test. It uses an explicit independent table/scoring order, verifies nonempty relevance pagination across score groups, checks deep RPC continuity at multiple offsets for every sort (including the ranked/unranked boundary, offset 100,000, and the final rows), records `EXPLAIN (ANALYZE, BUFFERS)` summaries, and enforces 20-sample warm p95 thresholds of 300 ms for exact title search and 400 ms for browse/filter. It waits for a second honest rate-limit window rather than exceeding or bypassing the public 60-per-minute bucket.
- pgTAP cursor tests now paginate the complete eight-row fixture for all six sort modes, reaching duplicate and null/sentinel tails. Route coverage asserts cursor pages cannot be shared-cached and invalid cursors are safely logged/redacted.
- Local `npm.cmd run check` passed with a process-only random cursor secret: lint, typecheck, 32 Vitest files / 121 tests, and production build. Targeted Prettier checks, schema lint, and 155/155 pgTAP assertions passed.
- The revised full-snapshot harness passed against active local snapshot `32d21d6c-27a6-48b5-9893-b3a2f310bb7a`: 179,619 rows, 31,059 ranked / 148,560 unranked, and SHA-256 `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9` were unchanged before/after. It made 89 HTTP requests across two rate-limit windows; 20-sample warm p95 was 272.31 ms for exact title search, 237.35 ms for rank cursor browse, and 70.46 ms for the representative hydrated filter. Rank RPC p95 was 204.91 ms shallow, 194.59 ms at the ranked/unranked boundary, 136.38 ms at offset 100,000, and 57.40 ms at the final offset. Deep end-of-snapshot function scans for all sorts executed in 50.87–80.327 ms with zero shared reads in the warm run.
- Before the final push, reviewable local commits `d77ed8e` and `0ec7a79` were independently reviewed. Re-review found no Critical or Important issues after `0ec7a79`; the deeper latency, nonempty relevance, and 20-sample improvements were committed before remote evidence was requested.
- Final reviewed code SHA `23f5e6a9251757805e97fb749238a1ddfe83f048` was pushed to PR #8. Fresh GitHub Actions run `31322160271` passed `quality`, `browser`, and `supabase`, including schema lint, 155/155 pgTAP assertions, concurrency regression, generated-type reproducibility, and the real local-Supabase browser journey. Vercel preview checks passed and GitHub reported the PR merge state `CLEAN`. Plan 2 is ready for normal review/merge coordination; no merge, migration, import, production configuration, deployment, or Discover UI switch was performed.

## Continuation update — 2026-08-09 (Plan 2 merge and production release)

- The owner explicitly authorized merging PR #8. GitHub merged head `87834b286ef4a6e4a4607cce0e89babdb199aaf9` into `master` as merge commit `963ea303b59075d543520d52ef5d7287232ae2b5` at `2026-08-09T16:30:11Z`.
- Post-merge GitHub Actions run `31323955789` passed `quality`, `browser`, and `supabase` for exact merge SHA `963ea30`, including the real local-Supabase browser journey. The only annotations were non-blocking notices that `actions/checkout@v4` and `actions/setup-node@v4` still target deprecated Node.js 20 internally while the workflow forces Node.js 24.
- The automatic Vercel production build initially failed closed because Production did not contain `CATALOG_DISCOVERY_CURSOR_SECRET`. Existing public aliases remained on the previous READY deployment, so the failed build did not replace production.
- After separate owner authorization, a cryptographically random 32-byte cursor secret was generated inside a short-lived local process, stored only as the server-side Vercel Production variable `CATALOG_DISCOVERY_CURSOR_SECRET`, and never printed or committed. An initial stdin form that included a trailing newline was immediately overwritten before deployment with a fresh one-line Base64 value.
- The failed exact-source deployment was redeployed from Git branch `master`, commit `963ea30`, as Vercel deployment `dpl_426LX82cgWYRT3Q8pfpGFLrGoHn7`. It reached READY in `iad1` at immutable URL `boardgame-taste-96xgr5yxw-shiniji123s-projects.vercel.app`.
- `boardgame-taste.vercel.app` and `meeple-mate.vercel.app` were explicitly mapped to the new READY deployment. Shallow `/api/health` and `/en/auth/sign-in` returned HTTP 200 on the immutable URL and both public aliases. Protected deep health and maintenance were not invoked.
- The hosted catalog migrations remained unapplied during the pre-merge verification, and this release performed no Supabase migration, catalog import, snapshot mutation, maintenance invocation, or Discover UI route switch. The primary rollback target is `dpl_5ak7iCozWwZRsmKwoYfpVy98MgyL` at `boardgame-taste-36wo2f8ei-shiniji123s-projects.vercel.app`.

## Continuation update — 2026-08-10 (Plan 3 discovery UI)

- Created branch `codex/bgg-catalog-plan3-discover-ui` from the released Plan 2 merge commit `963ea303b59075d543520d52ef5d7287232ae2b5`. The branch remains local and uncommitted; no push, pull request, deployment, migration, import, snapshot mutation, environment change, or maintenance operation was performed.
- Replaced the legacy `/api/catalog/browse` plus live `/api/catalog/search` Discover client with the bounded `/api/catalog/discover` contract. Query, all supported filters, sort, layout, and restorable page count are URL-driven. Changing query/filter/sort resets pagination; changing layout keeps the current result set and does not refetch it.
- Signed-cursor `Load more` appends one bounded page at a time. The URL records up to 20 restorable pages, and a reload follows the signed cursor chain only to that bounded page count instead of downloading the catalog. An expired or snapshot-mismatched cursor refreshes the latest first-page chain and presents an explicit stale-snapshot notice.
- Added Cards, List, and semantic desktop Table layouts with a mobile compact-list fallback, keyboard-operable layout controls, 44px-class touch targets, stable cover aspect ratios, lazy images, polite result counts, loading skeletons, empty/error/retry states, and responsive behavior at 320px. The selected layout is also stored under `meeplemate-catalog-layout`; an explicit URL layout remains authoritative and shareable.
- Lightweight results whose detail record is unavailable are labeled `Catalog only` in every layout. Their detail links remain available as the Plan requires, but Next.js prefetch is disabled for those links so simply rendering or scrolling results cannot trigger detail/BGG traffic. Table compact actions now have accessible names.
- Added URL-state unit tests and browser coverage for server discovery search, filter/layout restoration, keyboard layout changes, no layout refetch, local layout preference, signed-cursor append, page reload restoration, catalog-only no-prefetch behavior, expired-cursor recovery during both `Load more` and URL restoration, mobile fallback, and axe checks.
- Final local verification is green: `npm.cmd run check` passed lint, TypeScript, 33 Vitest files / 125 tests, and the production build with a process-only random cursor secret. Focused Discover Playwright coverage passed 20/20 across Chromium, the 320px touch project, Firefox, and WebKit. No database files changed, so the already-green Plan 2 schema/import evidence was not mutated or rerun for this UI-only slice.
- `graphify update .` completed after the source changes and rebuilt the code graph to 773 nodes, 1,362 edges, and 73 communities.

## Continuation update — 2026-08-10 (Plan 4 demand-driven detail hydration)

- Continued on local branch `codex/bgg-catalog-plan3-discover-ui` at Plan 3 commit `18a18a54c7a1a01871ef4215560de96f40b92551`. Plan 4 was subsequently committed as `09eac9f` (`plan 4`), which now matches local `master` and `origin/master`. No Plan 4 pull request, deployment, hosted migration, production import, environment change, maintenance invocation, or production BGG load test was performed during the implementation turn.
- Added forward-only local migration `202608100001_bgg_detail_hydration_queue.sql`. The existing durable `bgg_sync_jobs` table now records bounded priority, an allowlisted non-user request source, and last-request time. Active `game_detail` jobs remain deduplicated by BGG ID, may be reprioritized, preserve retry backoff when demand repeats, and use the existing `failed` state as the dead-letter state. Only IDs in the active lightweight snapshot are eligible, fresh details are skipped, and the enqueue/claim RPCs remain service-role-only.
- Request-driven workers use a dedicated detail-only claim RPC capped at 12 jobs, so a page request cannot drain unrelated legacy search/hot jobs. The regular protected cron still processes the general durable queue in bounded claims. Detail batches reuse `CatalogService.hydrateGames()`; fresh/refreshed IDs complete, while a failed revalidation can continue serving stale cache and still retain the safe 202/429/5xx error code for jittered exponential retry. Retry delay is capped at 60 minutes, attempts remain bounded by the row, and non-retryable/exhausted jobs move to `failed`.
- `/api/catalog/discover`, the compatibility search endpoint, and the hot endpoint now return local/cached previews before background detail work. Discover schedules only the first non-cursor page and advertises a bounded `detailHydration` state; the client polls only scheduled pages and replaces only cards whose hydrated record becomes available. Catalog-only labels now read `Details loading`, while fixed cover geometry remains unchanged.
- Game-detail HTML and `/api/catalog/games/[bggId]` are cache/index-first in Supabase mode. A missing detail for a valid active-snapshot title returns/renders lightweight title, rank, rating, attribution, placeholder cover, actions, and an unobtrusive hydration status immediately; the API returns HTTP 202 with `Retry-After`. Stale full detail remains visible while revalidation runs. Fixture mode retains its deterministic synchronous detail behavior.
- Add-to-library is an explicit signal through same-origin, rate-limited `POST /api/catalog/hydration`. The authoritative account-state save also enqueues missing IDs and hydrates them in batches of at most 12 before satisfying the existing `user_games` foreign key. The browser signal is fire-and-forget and never places BGG work on the title-search critical path.
- Local Supabase was deliberately reset while validating the forward migration. The current local database contains the repository seed/schema rather than the previously imported 179,619-row rehearsal snapshot; production and the external dump were not touched. Recreate that local rehearsal by rerunning the reviewed importer against the external dump if full-snapshot performance work resumes.
- Verification for this exact dirty tree: local migration reset succeeded; `db:test` passed 173/173 pgTAP assertions; generated types include both hydration RPCs and queue metadata; `npm.cmd run check` passed lint, typecheck, 35 Vitest files / 135 tests, and the production build; and focused Discover/status/axe Playwright coverage passed 24/24 across Chromium, 320px mobile, Firefox, and WebKit. `graphify update .` rebuilt the graph to 800 nodes, 1,414 edges, and 72 communities.

## Continuation update — 2026-08-10 (Plan 5 safe rollout and cleanup)

- Created local branch `codex/bgg-catalog-plan5-safe-rollout` from released Plan 4 commit `09eac9f`. Plan 5 changes remain local, uncommitted, and unpushed. No preview/production deployment, hosted migration, hosted catalog import, environment mutation, traffic split, maintenance invocation, or production BGG request/load test was performed.
- Added the four server-only Plan 5 switches: `CATALOG_DUMP_IMPORT`, `CATALOG_V2_SEARCH`, `CATALOG_LAYOUT_SWITCHER`, and `CATALOG_DEMAND_HYDRATION`. Local/test defaults preserve Plan 4 except that dump apply remains off; production builds must explicitly set every flag to `off` or `on`. None use `NEXT_PUBLIC_` or enter the browser bundle.
- `catalog_v2_search=off` restores the pre-Plan-3 Discover client and retains `/api/catalog/browse` plus `/api/catalog/search`; direct `/api/catalog/discover` calls fail closed with a safe no-store 404. `catalog_layout_switcher=off` keeps v2 search but forces list rendering without changing or deleting the existing `meeplemate-catalog-layout` key. `catalog_demand_hydration=off` restores synchronous detail/search enrichment and prevents demand enqueue/partial-detail work. The cron uses a new service-role-only legacy claim RPC so search/hot jobs continue while game-detail jobs remain untouched.
- Importer `--apply` now requires `CATALOG_DUMP_IMPORT=on` in addition to the existing explicit CLI and service-role gates. Dry-run behavior is unchanged. The flag must be returned to `off` after every authorized import attempt.
- Added forward-only local migration `202608100002_bgg_catalog_rollout_metrics.sql`. Its service-role-only aggregate RPC exposes active snapshot status/identity/source age/rows and detail queue depth/oldest age/status counts/max attempts without raw query, BGG payload, token, user identity, library state, or job contents. Protected deep health now includes database latency, boolean rollout flags, snapshot freshness, and queue aggregates; shallow health remains unchanged. Protected cron emits `catalog.rollout.health` and hydration cache-hit/refreshed/stale-fallback counters.
- Discovery/search/hot/browse telemetry now uses allowlisted query-length/result-count buckets, no-result flags, match mode, cache/snapshot age, BGG status categories, and bounded queue summaries. Exact raw search text/cursors remain absent. The old browse route no longer logs raw error messages.
- Completed the compatibility inventory in `docs/BGG_CATALOG_PLAN_5_SAFE_ROLLOUT_2026-08-10.md`. Browse/search now send `Deprecation: true`, a successor link to `/api/catalog/discover`, and `x-catalog-compatibility: legacy`, but deliberately have no `Sunset` date and were not removed because onboarding and rollback still consume them. Removal requires a production-started 30-day window, 14 consecutive zero-uninventoried-consumer days, consumer migration, and a later reviewed release.
- Local database reset, migration application, generated-type reproduction, schema lint, and pgTAP all passed; the final database suite is 189/189. The local reset again leaves only repository schema/seed, not the external 179,619-row rehearsal snapshot; production and the external dump were untouched.
- Final code verification used a process-only cryptographically random cursor secret and explicit local rollout settings. `npm.cmd run check` passed lint, typecheck, 41 Vitest files / 148 tests, and the production build. The normal v2 Discover/status/layout/cursor/axe slice passed 24/24 across Chromium, 320px mobile, Firefox, and WebKit. Two dedicated Chromium rollout rehearsals passed: all catalog flags off restored legacy browse/search with deprecation headers and zero Discover-v2 requests; v2 on plus layout off retained bounded search while forcing list view. Import-off and hydration-off API tests fail closed before write/queue work.
- `graphify update .` completed after the final code changes and rebuilt the graph to 828 nodes, 1,470 edges, and 78 communities.
- Plan 5 is code-ready and locally rehearsed, not production-complete. Remaining owner/operator gates are preview/production flag configuration, additive hosted migration/import approval, full-size preview load evidence, provider dashboards for SLO/no-result/DB/queue/BGG/cache/snapshot signals, named primary and backup alert delivery, a small production traffic split and observation window, attribution audit, and the same-SHA rollback rehearsal. Rollback must keep active/retired snapshots and forward-only migrations intact.

## Continuation update — 2026-08-10 (no-cost Plan 5 operator rollout)

- Production canonical `boardgame-taste.vercel.app` was explicitly mapped to Plan 5 deployment `dpl_GLsVHYckUYP5Wt1qNQCCQQ9d6rCp` for source SHA `bb2d9dad`, with all four Plan 5 flags off. Shallow health and legacy browse returned 200; v2 Discover returned the expected safe 404. The previous production deployment `dpl_426LX82cgWYRT3Q8pfpGFLrGoHn7` remains the rollback target.
- A separate default-Free Supabase project, `BoardgameTaste-Preview` (`ekbpakytwwgnnxapkmnr`, `ap-southeast-1`), was created instead of paid Supabase Branching. All 18 migrations through `202608100004_nine_plus_player_filter.sql` were applied. The reviewed BGG CSV imported 179,619 distinct rows (31,059 ranked / 148,560 unranked) into active snapshot `a9071f25-5d2c-4e20-b6eb-7f3e33386643`; source SHA-256 is `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`. Import apply was process-scoped and `CATALOG_DUMP_IMPORT` is off afterward.
- The final protected Preview deployment is `dpl_23Gi1pd8C7rBo7hBBqTAvMUmCZLo` at `boardgame-taste-i67zcd3a2-shiniji123s-projects.vercel.app`. A single Hobby-compatible function region is pinned to `sin1`; response headers confirm `sin1::sin1`. The full index reports 179,619 rows and `full-title-index` coverage.
- Preview branch flags are dump import off, v2 search on, layout switcher on, and demand hydration off. Hydration was safely rolled back after the earlier fixture-adapter deployment produced two expected `BGG_GAME_NOT_FOUND` dead letters. The final deployment schedules no hydration and its one-hour error-level Runtime Log scan was empty.
- Final-deployment cache-miss server evidence: rank browse p95 301 ms across 8 samples (passes 400 ms); warm title p95 199 ms across 5 samples (passes 300 ms), although including the first cold request gives 308 ms; name browse has only one cold cache-miss at 648 ms and therefore lacks enough warm samples. No production data-path rollout is authorized by this evidence.
- Free monitoring uses the existing Vercel Runtime Logs and structured catalog events. Added reusable HTTP and Runtime Log evaluators to the repository. Paid Vercel Drains/alerts, paid Rolling Releases/traffic split, paid Supabase Branching, and a potentially billable private-repository Actions schedule were deliberately not enabled. Named primary/backup alerts and percentage canary remain open operator gates.
- No hosted Production migration, Production catalog import, Production BGG load, production percentage canary, or destructive database operation occurred. The next safe work is to obtain enough name-browse samples, configure/rehearse a live BGG adapter without exposing its token, establish no-cost named alert delivery if available, audit attribution, then repeat the same-SHA rollback gate before any Production data-path enablement.

## Continuation update — 2026-08-12 (Production full catalog and no-cost closure)

- Current branch is `codex/profile-social-catalog-ux-overhaul`. Source commit `965b951` is deployed as READY Production deployment `dpl_HCHtTmpBnnGnCoaUH13pT1s523kh` (`sin1`) at immutable URL `boardgame-taste-eqgaronu4-shiniji123s-projects.vercel.app`; canonical `https://boardgame-taste.vercel.app` points to it. The rollback target is `dpl_GLsVHYckUYP5Wt1qNQCCQQ9d6rCp`.
- Production flags are dump import off, v2 search on, layout switcher off, and demand hydration off. Production smoke verification on 2026-08-12 returned health and `/en/discover` HTTP 200, 179,619 rank/name results with `full-title-index` coverage, an `Azul` title result, idle hydration, and no error-level logs for the active deployment.
- Production active snapshot is `335ecd5a-a301-4c3e-b908-74581a1509c2`: 179,619 valid distinct rows, 0 invalid, 0 duplicates, 31,059 ranked, 148,560 unranked, source checksum `63ed9e6389df35c9a42d04221e57e6efcda5d04e2293f52ae55f9225cd58d6b9`, and 230,669 ms import duration. Failed snapshot count is zero and database size is 181 MB. Two exact-verified failed staging snapshots containing partial 60,000- and 56,000-row imports were cascade-deleted after activation and cannot be recovered; active data was not deleted.
- The importer at `965b951` uses idempotent upsert, bounded transient retry, and an exact persisted-row check before activation. `npm run test:catalog-import` passed 9/9 and the full code check passed 42 Vitest files / 149 tests before deployment. The live BGG adapter was verified with BGG ID 84876 (`The Castles of Burgundy`) and a fresh Production cache row; no BGG load test was run.
- Added local migrations `202608100005_bgg_catalog_name_sort_index.sql` and `202608100006_harden_plan5_function_execute_privileges.sql`. The covering name index reduced 20 cache-miss Production name-browse samples to p95/max 107 ms. The privilege migration was applied to both Production and `BoardgameTaste-Preview`; all seven Plan 5 `SECURITY DEFINER` RPC ACLs now contain only `postgres` and `service_role`. Local migration application and schema lint passed; pgTAP now passes 211/211 including explicit anon/authenticated/service-role regression assertions for all seven RPCs.
- Supabase security advisor no longer reports Plan 5 RPCs. Remaining warnings are intentionally public/member RPCs that enforce their own contract and leaked-password protection, which was not enabled under the no-cost instruction. Paid alerting/drains, paid traffic splitting, paid branching, and potentially billable scheduled private-repository Actions remain disabled.
- During the operation the Supabase CLI unexpectedly displayed a disabled legacy service-role key in private tool output. No key is committed; the modern secret key stayed process-only and was never printed. Rotation of the disabled legacy credential remains optional defense-in-depth.
- The only repository work remaining after this note is to commit and push migrations 005/006, the refreshed release documentation, and Graphify output after final verification.

## Owner-facing note (ภาษาไทย)

- ไฟล์นี้ไม่เก็บ token, password หรือ secret ใด ๆ ครับ
- เวลาเริ่มแชทใหม่ ให้ส่ง prompt ด้านบนเพียงชุดเดียว ไม่จำเป็นต้องคัดลอกประวัติแชททั้งหมด
- ถ้าแชทใหม่กำลังจะแก้โค้ด ให้ Agent ตรวจ Git และใช้ Graphify ก่อน จะช่วยลดการเปิดไฟล์จำนวนมากและประหยัด Credit
- งานที่เกี่ยวกับ SMTP, monitoring, backup, legal review และผู้ดูแลสำรอง ต้องมีการตั้งค่าหรือหลักฐานจริงจากคุณ จึงจะถือว่าเสร็จ
- หาก Agent ทำ release ใหม่ ให้แก้ SHA, deployment ID, rollback target, ผลทดสอบ และงานค้างในไฟล์นี้ทันที เพื่อให้แชทถัดไปไม่ใช้ข้อมูลเก่า
