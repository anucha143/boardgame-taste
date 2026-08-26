# BoardgameTaste Cloudflare Free static/dynamic redesign

> Historical phase evidence through 2026-08-25. The compatibility-backend
> topology described below has been superseded by the zero-Vercel release
> candidate. Current deployment, secrets, maintenance and rollback instructions
> are in [CLOUDFLARE_ZERO_VERCEL_CUTOVER.md](CLOUDFLARE_ZERO_VERCEL_CUTOVER.md).
> Do not recreate `DYNAMIC_ORIGIN` or a Vercel bypass secret from this record.

## Objective

Prove whether BoardgameTaste can remain on free hosting by removing the Next/OpenNext server bootstrap from static page requests and decomposing dynamic work into independently measurable boundaries. This project starts from migration evidence commit `b0c231d` on branch `codex/cloudflare-free-static-split-redesign`.

Success still requires security/privacy parity. “Static shell” never means embedding private data or trusting a client redirect as authorization.

## Verified baseline

The original 2026-08-21 baseline contained five zero-hydration content routes and the first `/en/discover` client shell. The 2026-08-25 isolated-staging release candidate now packages 16 static routes and 11 standalone client shells, including auth and the allowlisted member routes. Browser-direct account traffic uses Supabase Auth/RLS; callback, MFA and compatibility operations stay dynamic. Thin health/catalog routes and authenticated background dispatch now execute in the isolated gateway. Hosted full-Worker telemetry before this split measured:

| Workload            |   Observed CPU |
| ------------------- | -------------: |
| Landing SSR         |       47–59 ms |
| Sign-in SSR         |          37 ms |
| Protected shell/API |       36–48 ms |
| `/_next/image`      |          23 ms |
| Share card          | up to 1,251 ms |

The target for every Worker-executed request remains p95 ≤8 ms with no `exceededCpu`; ≥10 ms or repeat termination fails the Free gate.

## Target topology

```text
Browser
  ├─ static allowlist ──> Cloudflare Static Assets
  │                       landing, legal, metadata, immutable CSS/media
  │                       discovery, auth and member HTML/client bundles
  │                       no Worker invocation and no Next client runtime
  │
  └─ dynamic allowlist ─> thin Cloudflare gateway (<8 ms p95 target)
                          ├─ direct thin health/catalog routes
                          ├─ authenticated background dispatch
                          └─ transition: dedicated compatibility backend

Browser-direct Supabase Auth/RLS handles ordinary account reads and writes. The dynamic callback, MFA challenge, destructive/export/moderation operations and other unseparated routes remain fail-closed behind the compatibility backend.
```

The gateway keeps the browser same-origin, forwards cookies, rewrites same-backend redirects and strips an exact backend cookie domain. For mutations it rejects foreign `Origin` values and cross-site Fetch Metadata at the public boundary, then rewrites the accepted or absent Origin to the backend origin and removes `Sec-Fetch-Site` before the server-to-server subrequest. This prevents the proxy hop from looking cross-site to the existing backend CSRF guard without trusting a foreign browser request. For a protected Vercel compatibility backend it discards any caller-supplied bypass headers and injects `VERCEL_AUTOMATION_BYPASS_SECRET` from its own binding. It returns 503 when the dynamic origin or required Vercel bypass is unavailable. Neither secret nor a production origin is stored in Git.

## Route split

### Phase 1: static assets now

- `/en`
- `/en/community-guidelines`
- `/en/data-sources`
- `/en/privacy`
- `/en/terms`
- `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`
- CSS/fonts/media and `powered-by-bgg.svg`

The packaging step reuses Next's prerendered HTML, removes hydration/Flight payloads and external Next scripts, retains only the small React streaming reveal helpers, emits their CSP hashes and rejects any remaining dynamic `/_next/*` dependency. Static CSS/fonts are relocated to `/_static-shell/*`; the original `/_next/*` namespace is reserved for compatibility-backend CSS, JavaScript and image requests from dynamic pages.

### Phase 5: discovery, auth and member client shells

- `/en/discover` is served from Static Assets as a small placeholder document with no fixture or private account state.
- A content-hashed bundle under `/_static-shell/client/` mounts the existing `DiscoverClient` and `MemberShell` with production-style remote account mode.
- Targeted `next/link`, `next/image` and `next/navigation` shims use ordinary anchors, origin images and browser History state. The bundle has no Next router, Flight or `/_next/*` dependency.
- Catalog reads use the thin same-origin `/api/catalog/*` routes. Auth and ordinary account reads/writes use browser-direct Supabase Auth/RLS. Anonymous account access remains fail-closed, and account actions redirect to sign-in with the complete discovery URL.
- Packaging and dry-run checks reject Next runtime paths and secret names in the document or client bundle. Hosted no-invocation and CPU evidence is still required before this route is accepted remotely.

The static auth shells are `/en/auth/sign-in` and `/en/auth/sign-up`; `/en/auth/callback` and `/en/auth/mfa` remain dynamic. Static member shells are `/en/home`, `/en/library`, `/en/plays`, `/en/plays/new`, `/en/recommendations`, `/en/profile`, `/en/settings` and `/en/onboarding`. They contain no embedded user state and treat client gating only as navigation UX; Supabase RLS and dynamic server boundaries remain authoritative.

### Remaining static/client-shell candidates

| Group          | Routes                                                               | Required change before static acceptance                                                                   |
| -------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Auth           | MFA                                                                  | sign-in/sign-up accepted as client shells; keep the MFA challenge and fresh AAL checks dynamic             |
| Member shells  | home, library, plays, recommendations, profile, settings, onboarding | accepted on isolated staging; client auth/MFA gate is UX only and RLS remains fail-closed                  |
| Game detail    | `/en/games/:bggId`                                                   | bounded popular-game pre-generation plus client fallback; no 179k-page build                               |
| Public profile | `/en/u/:username`                                                    | pre-generate only public projection with explicit invalidation; private/unlisted stay dynamic              |
| Social image   | share/OG                                                             | generate on profile publication/update and store static public-only card; no signed/private avatar leakage |

### Dynamic route disposition candidates

| Class                       | Examples                                                                         | First target                                                     |
| --------------------------- | -------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| Browser Supabase/RLS        | sign-in/up, MFA, ordinary user state reads/writes                                | remove proxy CPU while retaining Supabase Auth/RLS               |
| Thin Worker/RPC             | health, cached catalog browse/discover/search, feedback/events/report submission | plain Fetch API router; measure each route independently         |
| Compatibility backend first | callback, export/deletion, moderation, avatar transform                          | keep on isolated backend until equivalent tests exist            |
| Background/pre-generated    | BGG XML hydration, full cron, social images                                      | scheduled/background runtime; never force into 10 ms request CPU |

## Security invariants

1. Static output contains no cookies, access tokens, service-role key, signed avatar URL, user profile state or Flight payload.
2. Protected APIs validate the user and fresh MFA assurance; client gating is navigation UX only.
3. Supabase RLS/privilege tests remain mandatory and migrations remain forward-only.
4. Gateway proxying is allowlisted and fail-closed; staging never defaults to production or trusts a caller-supplied Vercel bypass header.
5. Mutations retain same-origin/CSRF controls, rate limits, audit behavior and `private, no-store` responses.
6. Public-profile/social artifacts contain only the privacy projection current at generation time and require deterministic invalidation.

## Implementation phases and gates

1. **Static packaging spike:** build/package the five verified SSG routes, dry-run gateway bundle, assert no Next runtime/Flight/image optimizer dependency.
2. **Local gateway acceptance:** static headers/redirects, dynamic fail-closed behavior, cookie/redirect proxy tests and browser rendering without hydration.
3. **Isolated remote staging:** create `boardgametaste-free.*.workers.dev` only after review; use a dedicated non-production backend and synthetic accounts.
4. **Hosted measurement:** static routes must show no Worker invocation; gateway p95 CPU ≤8 ms and zero 1102.
5. **Client-shell migration:** discovery, auth and member shells have local and isolated-hosted acceptance. Callback and MFA remain dynamic.
6. **API decomposition:** health and bounded catalog discover/browse/search are measured thin routes; the compatibility backend remains for heavy operations.
7. **Background/pre-generation:** authenticated background dispatch, BGG hydration scheduling and privacy-aware social-card pre-generation have local and isolated-hosted evidence.
8. **Production decision:** engineering acceptance is complete for isolated staging, but production cutover is **NO-GO** until every external owner gate is closed with evidence.

## Current execution boundary

- The isolated staging gateway is deployed at `https://boardgametaste-free.anucha143.workers.dev` and currently proxies dynamic traffic to an approved immutable Vercel Preview deployment protected by a dedicated automation-bypass secret.
- The existing `boardgametaste` Worker, Vercel production, Supabase callback/settings, DNS, repository name and Cron are unchanged.
- Do not attach a custom domain, DNS route or Cron to the new Worker. Do not point `DYNAMIC_ORIGIN` at production without a separate owner decision and the full production acceptance matrix.
- Revoke the dedicated Vercel automation-bypass secret when the compatibility backend is retired or if it is suspected to be exposed.

## Local POC evidence — 2026-08-21

- `cf:free:static:build` produced the 5 allowlisted routes plus `404.html`, metadata, CSS/fonts and attribution assets: 18 files / 188,922 bytes.
- Packaged HTML contains no `self.__next_f`, external script source or `/_next/image` URL. The manifest records `nextClientRuntime: false` and one CSP hash for the retained streaming reveal helper.
- Wrangler dry-run read the static collection successfully; the gateway script is 3,308 bytes raw / 1,564 bytes gzip.
- Real Chromium navigation rendered the complete landing and privacy pages. The document contained one inline non-Flight script, zero hidden streaming containers and zero browser console errors.
- Landing loaded only the document, CSS, font and icon/attribution assets. No Next JavaScript chunk or API request was made.
- `/__edge/health` returned 200/`no-store` with `dynamicOriginConfigured: false`; `/api/health` returned the intentional 503/`no-store` fail-closed response.
- Local Wrangler accepted all 3 redirect rules and 3 header rules. No remote Worker, secret, callback, Cron or DNS change was made.

## Phase 5 discovery local evidence — 2026-08-21

- The packaged discovery document is 1,877 bytes and contains no `self.__next_f`, `/_next/*`, external Next script or fixture profile data. Its only external script is the content-hashed discovery bundle under `/_static-shell/client/`.
- The complete static collection contains 6 routes, 20 files and 834,242 bytes. The standalone discovery bundle is 643,333 bytes before transfer compression and remains below the 5 MB Static Assets gate.
- Wrangler dry-run accepts the static collection and reports one client shell. The gateway remains approximately 1.6 KB gzip, below the 32 KB project gate.
- Real Chromium loaded the shell, searched for `Azul`, applied a 2-player filter, changed list/cards layout and preserved those values in the URL. Catalog reads returned 200 through the dynamic gateway.
- Clicking an account action while anonymous requested catalog hydration successfully, then navigated to sign-in with the full discovery URL in `next=`. The expected anonymous `/api/me/state` probe returned 401; there were no application exceptions or failed static/catalog resources.
- Mutation proxy checks accept the exact public or non-browser absent Origin after rewriting for the backend, reject a foreign Origin or cross-site Fetch Metadata with 403 and remove accepted browser metadata that would otherwise cause a false CSRF rejection on the proxy hop.

## Isolated hosted evidence — 2026-08-21

- Deployed Worker version `82408891-8c93-40cd-a31b-7c573778c8cb` with secret bindings named `DYNAMIC_ORIGIN` and `VERCEL_AUTOMATION_BYPASS_SECRET`; values were not written to Git, logs or this document.
- `/__edge/health`, `/api/health`, `/en/auth/sign-in` and one representative `/_next/static/chunks/*` asset each completed 20/20 requests with HTTP 200 and Worker outcome `ok`.
- Wrangler tail reported 0 ms p50 and p95 CPU for each 20-request route group. Observed maxima were 0 ms for edge health, 1 ms for API health and 3 ms for both SSR sign-in and the Next chunk. No `exceededCpu`, 1102 or 5xx occurred.
- Twenty static `/en/` requests and twenty `/_static-shell/*.css` requests produced zero Worker-tail events, confirming that the static asset allowlist bypasses the gateway. Browser responses also lacked `x-boardgametaste-route`.
- Chromium loaded the static landing with its CSS/font/icon entirely from the static namespace and produced zero console errors. Dynamic sign-in loaded its Vercel Preview HTML, CSS, JavaScript and media through the gateway and hydrated sufficiently to show client-side invalid-email validation.
- The only browser console error on the dynamic preview was Vercel's optional preview-toolbar script being rejected by the application's CSP. Application resources loaded successfully; CSP was intentionally not weakened for preview tooling.
- An anonymous cross-origin `POST /api/events` from `https://attacker.example` was rejected at the gateway with HTTP 403 / `CROSS_ORIGIN_MUTATION`, outcome `ok` and 0 ms CPU.
- This validates the static/gateway topology and its Free CPU gate only. The Vercel Preview is still a compatibility backend; authenticated MFA/privacy/mutation parity, API decomposition, background work and production cutover remain future gates.

## Phase 5 discovery hosted evidence — 2026-08-21

- Deployed isolated Worker version `a877508f-e908-40da-9613-fb60ee18c56e` with `DYNAMIC_ORIGIN` pointing to the approved protected Vercel Preview branch alias. The existing automation-bypass secret was retained; neither secret value was written to Git, logs or this document.
- Twenty `/en/discover/` document requests and twenty content-hashed discovery-bundle requests completed with HTTP 200, lacked `x-boardgametaste-route` and produced zero matching Worker-tail events. This confirms that both Phase 5 static resources bypass the gateway.
- Twenty valid `/api/catalog/discover?q=Azul&limit=1` requests completed with HTTP 200, `x-boardgametaste-route: dynamic-gateway` and Worker outcome `ok`. Tail samples reported 0 ms CPU at p50, p95 and maximum; no `exceededCpu`, 1102 or 5xx occurred.
- Hosted Chromium rendered the discovery shell, searched for `Azul`, applied the two-player filter and displayed catalog cards. The catalog request returned 200; the expected anonymous `/api/me/state` probe returned 401 without breaking the page.
- Clicking an anonymous account action hydrated the catalog entry with HTTP 202 and redirected to sign-in while preserving the complete discovery URL in `next=`. The dynamic preview's only console issue remained Vercel's optional preview-toolbar script being rejected by the application CSP.
- A hostile cross-origin `POST /api/events` was rejected before proxying with HTTP 403 and private/no-store response headers. No DNS, custom domain, Cron, Supabase callback or production deployment was changed.

## Phase 5b auth-shell local evidence — 2026-08-25

- `/en/auth/sign-in` and `/en/auth/sign-up` now package as static HTML and share one content-hashed auth bundle. Query parsing, locale-scoped `next` validation and callback error recovery run in the browser.
- Password sign-in, password sign-up, confirmation resend and OAuth authorization call Supabase Auth from the browser. OAuth sign-up makes one same-origin request only to obtain a short-lived, provider-bound consent ticket; the browser still starts the Supabase PKCE flow directly.
- OAuth identities are provisioned as private `pending_consent` accounts. The dynamic callback verifies the signed ticket and activates the account through a service-role-only RPC; missing, expired or tampered consent signs out and removes the unusable identity.
- `/en/auth/callback` and `/en/auth/mfa` remain on the dynamic gateway allowlist. The callback fetches fresh MFA assurance before profile reads, and indeterminate assurance redirects to MFA. Existing protected page/API boundaries continue to validate identity and fresh AAL fail-closed.
- `cf:free:dry-run` packaged 8 static routes and 23 files / 1,675,242 bytes. The shared auth bundle is 828,677 bytes before transfer compression. The full static collection remains below the 5 MB guardrail, and the gateway is 1,602 bytes gzip.
- Real Chromium rendered both auth shells, preserved `/en/settings` in `next=`, navigated between sign-in and sign-up and showed client-side invalid-email validation. The initial smoke exposed an unnecessary `/api/me/state` probe, which was removed with the unused member-data provider. The final browser smoke loaded only the static document, CSS, font, icon and auth bundle before user action, with zero console errors or warnings.
- Local responses for the sign-in document and auth bundle returned 200 without `x-boardgametaste-route`; the callback failed closed with 503/`DYNAMIC_ORIGIN_UNAVAILABLE` when the compatibility origin was intentionally absent.
- Unit coverage verifies direct Supabase password/sign-up/OAuth calls, safe callback construction, provider-bound consent tickets, callback activation/rejection, fresh-AAL failure behavior and the static/dynamic gateway allowlist.

## Phase 5b auth-shell hosted evidence — 2026-08-25

- Deployed isolated Worker version `60fefae7-f1cf-4259-9a5c-0969281fe1fc`. `DYNAMIC_ORIGIN` points to immutable Vercel Preview deployment `dpl_Ag47KJD78sFfk72wSMqC6D9qKB8w`; the existing automation-bypass secret remains secret-managed. The branch deployment uses dedicated Supabase Preview project `ekbpakytwwgnnxapkmnr` and migration `202608250001_oauth_signup_consent.sql`.
- Twenty requests each to `/en/auth/sign-in/`, `/en/auth/sign-up/` and `/_static-shell/client/auth-6T4GNIPL.js` returned HTTP 200 without `x-boardgametaste-route` and produced zero Worker-tail events. Both documents and their client bundle therefore bypass the Worker.
- Independent 20-event dynamic samples all had Worker outcome `ok`, zero 5xx, zero `exceededCpu` and zero 1102. Consent CPU was 1 ms p95 / 1 ms max; callback was 1/1 ms; MFA was 1/1 ms; and the protected API was 1/2 ms. Consent first returned valid tickets and then its expected 429 responses after the staging rate-limit bucket was consumed; callback returned 307, MFA 200 and anonymous protected access 401.
- Hosted Chromium created a disposable account through the static sign-up shell and Preview Supabase Auth directly, traversed the dynamic callback with HTTP 307 and reached onboarding. A separate confirmation-required account traversed the callback's `token_hash` verification path and also reached onboarding.
- After a one-minute staging JWT expiry, Chromium observed browser-direct `POST /auth/v1/token?grant_type=refresh_token` responses from Preview Supabase with HTTP 200 while the protected account state remained available.
- Chromium enrolled and verified a TOTP factor, signed out, signed in again through the static password shell and was redirected to dynamic MFA. The protected API rejected the AAL1 session fail-closed with HTTP 401 / `AUTH_REQUIRED`; after the TOTP challenge raised the session to AAL2, the same API returned HTTP 200.
- The only browser console issue was Vercel's optional preview-toolbar script being rejected by the existing CSP. Application static, Supabase Auth and compatibility-backend requests completed successfully; CSP was not weakened for preview tooling.
- Both synthetic users were deleted after the run and the Preview Auth user lookup confirmed zero remaining test accounts. Preview Auth was restored to `mailer_autoconfirm=false` and a 3,600-second JWT lifetime. DNS, custom domains, production Supabase configuration, production Vercel, Cron and the existing production Worker were unchanged.

## Phase 5c–8 isolated-staging release candidate — 2026-08-25

### Release-candidate boundary

- Source branch `codex/cloudflare-free-complete-roadmap`, implementation commit `5c33f40`, packages 16 static routes, 11 standalone client shells and 32 files / 3,153,776 bytes. The allowlist adds `/en/home`, `/en/library`, `/en/plays`, `/en/plays/new`, `/en/recommendations`, `/en/profile`, `/en/settings` and `/en/onboarding` without embedding account state.
- The client bundles use the dedicated Supabase Preview project `ekbpakytwwgnnxapkmnr`. Packaging rejects missing or empty public values, non-HTTPS or loopback site/Supabase URLs, service-role/secret names and unresolved `process.env.NEXT_PUBLIC_*` expressions. The checked collection contains neither a loopback endpoint nor unresolved public environment access, and CSP explicitly permits only the validated Supabase origin.
- Ordinary account state is read and written through Supabase Auth/RLS, including a revision-checked `save_account_state_v6` mutation. Authorization, MFA assurance and RLS remain fail-closed. The direct reader retries only the bounded Supabase `PGRST303` future-issued-JWT race immediately after MFA token rotation; permission and all other errors remain terminal.
- Forward-only Preview migrations through `202608250006_profile_social_artifact_delivery_ensure.sql` add revision-aware privacy-preserving account writes, the minimum authenticated relation lookup grants, private social-artifact state and an atomic service-only delivery enqueue boundary. Preview verification confirmed the function exists and is executable by `service_role` only. No production migration or Supabase configuration was changed.
- The isolated gateway release candidate is Worker version `b9d368cd-4190-48f5-9d71-242a44a1e867`, with dynamic compatibility traffic pointing to immutable Vercel Preview deployment `dpl_9oNVzquPQFZYu5hBeAwW87XWvaGZ` (`https://boardgame-taste-ds81n1nf6-shiniji123s-projects.vercel.app`). Secret values remain only in the deployment secret managers.

### Phase 5c member-shell evidence

- Twenty representative member-document requests and twenty requests for `/_static-shell/client/member-RGXOB6YB.js` returned HTTP 200, lacked `x-boardgametaste-route` and produced no Wrangler-tail events. Static documents and their client bundle therefore did not invoke the Worker.
- Hosted Chromium created a disposable Preview account, completed all four onboarding steps, loaded the real catalog taxonomy, selected games and rendered home, profile and settings from browser-direct RLS state. A full reload preserved the account state with zero application console errors.
- Privacy changed private → public → private through the direct revision-checked mutation. The public transition created a share-card job; the private transition invalidated the public artifact. The shell never used private embedded bootstrap data.
- A real TOTP enrollment, sign-out and password sign-in produced an AAL1 session that redirected fail-closed to dynamic `/en/auth/mfa`. A valid TOTP challenge raised the session to AAL2 and restored the complete member state. The final run completed with zero application console errors.

### Phase 6 thin-API evidence

- `/api/health`, `/api/catalog/discover`, `/api/catalog/browse` and `/api/catalog/search` execute in the thin gateway with bounded Supabase calls and explicit CORS/cache/error behavior; heavy compatibility routes are unchanged.
- Twenty hosted requests per route completed 80/80 with HTTP 200, `x-boardgametaste-route: thin-worker`, Worker outcome `ok`, zero 429, zero 5xx, zero 1102 and no CPU termination.
- Observed CPU p95/max was 0/0 ms for health, 3/4 ms for discover, 4/5 ms for browse and 3/5 ms for search. Combined p95 was 4 ms and maximum was 5 ms, below the 8 ms gate.

### Phase 7 background and pre-generation evidence

- The scheduled/background boundary claims bounded BGG refresh, discovery hydration and social-artifact jobs with leases, retries and idempotent completion. Public request paths enqueue work; they do not perform BGG XML hydration or image rendering inside the request CPU budget.
- Anonymous background dispatch returned 401. Authenticated staging dispatch returned 200 and processed 50 refresh candidates, 36 discovery candidates and 12/12 claimed jobs successfully in the initial run.
- The final deterministic fixture run removed only 12 synthetic Preview discovery jobs whose indexed IDs are intentionally absent from `DemoCatalogSource`, expired and re-enqueued all six supported fixture games through `enqueue_bgg_detail_hydration`, then completed 6/6 claimed jobs with zero retryable or failed updates. A read-only follow-up found zero active jobs and all six fixture games fresh. This was isolated Preview queue maintenance; no production data was touched.
- After a public profile transition, the first social-card request returned 202. One authenticated background run claimed and generated one card; the next request returned a valid 143,245-byte `image/png`. After restoring privacy to private, the card returned 404 and background processing claimed and removed the invalid artifact.
- Repeated share-card delivery requests use the atomic `ensure_profile_social_artifact_job` boundary, so an existing pending, leased or retryable generation is coalesced instead of having its generation or lease reset.
- Local real-Supabase Chromium coverage exercises sign-up/callback, direct RLS state, onboarding, preferences, privacy, library/play mutations, recommendations, public/private social-card behavior, export, reporting/moderation, deletion and scheduled background processing. Database pgTAP protects RLS, revision conflict, privacy projection and background-job behavior.

### Phase 8 rollback and production decision

- Rollback was rehearsed without DNS changes against the exact final candidate: isolated staging temporarily moved from `b9d368cd-4190-48f5-9d71-242a44a1e867` to the compatible previous-code/current-secret snapshot `dc6469b4-2cc0-4adf-8599-d5e540e27875`, where edge health and a static route remained 200, then restored the final candidate at 100%. Final health, the member document and `member-RGXOB6YB.js` all returned 200; only health carried the expected `thin-worker` route header.
- The synthetic account used for hosted auth/MFA/privacy evidence was deleted through the Preview Admin boundary and a follow-up lookup returned 404. Browser state and local credential artifacts were removed after evidence capture.
- **Isolated-staging engineering decision: GO.** Phase 5c member shells, Phase 6 thin APIs and Phase 7 background/pre-generation meet their security, privacy, CPU and rollback gates on the isolated Worker.
- **Production-cutover decision: NO-GO.** BGG production approval/token evidence, monitoring and primary/backup alert delivery, an isolated backup restore drill, production SMTP, legal/support/operator ownership, real Safari and manual screen-reader release-candidate evidence, and production incident/rollback contacts remain external owner gates in [NEXT_DEVELOPMENT_ROADMAP.md](NEXT_DEVELOPMENT_ROADMAP.md).
- No DNS route, custom domain, production Worker, Vercel production deployment, production Supabase project/callback, production Cron or production secret was changed. A production cutover requires a new owner decision against one immutable release candidate after every P0 gate has dated evidence.
