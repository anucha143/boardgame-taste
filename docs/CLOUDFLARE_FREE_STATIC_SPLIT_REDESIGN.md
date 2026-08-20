# BoardgameTaste Cloudflare Free static/dynamic redesign

## Objective

Prove whether BoardgameTaste can remain on free hosting by removing the Next/OpenNext server bootstrap from static page requests and decomposing dynamic work into independently measurable boundaries. This project starts from migration evidence commit `b0c231d` on branch `codex/cloudflare-free-static-split-redesign`.

Success still requires security/privacy parity. “Static shell” never means embedding private data or trusting a client redirect as authorization.

## Verified baseline

The 2026-08-21 baseline build contains 6 SSG routes, of which 5 are zero-hydration content candidates for phase 1; `/en/discover` still requires client JavaScript and a catalog API. The same build contains 4 static metadata routes, 18 dynamic page/image routes and 25 API routes. Hosted full-Worker telemetry previously measured:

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
  │                       no Worker invocation, no Next hydration
  │
  └─ dynamic allowlist ─> thin Cloudflare gateway (<8 ms p95 target)
                          ├─ transition: dedicated compatibility backend
                          ├─ direct browser Supabase Auth/RLS candidates
                          ├─ thin Worker/Supabase RPC candidates
                          └─ background/pre-generation candidates
```

The gateway keeps the browser same-origin, forwards cookies, rewrites same-backend redirects and strips an exact backend cookie domain. For mutation requests with an `Origin`, it first requires the exact public origin and only then rewrites it to the backend origin so the existing backend CSRF guard remains effective. It returns 503 when `DYNAMIC_ORIGIN` is absent/invalid/self-referential. No production origin is stored in Git.

## Route split

### Phase 1: static assets now

- `/en`
- `/en/community-guidelines`
- `/en/data-sources`
- `/en/privacy`
- `/en/terms`
- `/icon.svg`, `/manifest.webmanifest`, `/robots.txt`, `/sitemap.xml`
- CSS/fonts/media and `powered-by-bgg.svg`

The packaging step reuses Next's prerendered HTML, removes hydration/Flight payloads and external Next scripts, retains only the small React streaming reveal helpers, emits their CSP hashes and rejects any remaining `/_next/image` dependency.

### Static/client-shell candidates

| Group          | Routes                                                               | Required change before static acceptance                                                                   |
| -------------- | -------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------- |
| Discovery      | `/en/discover`                                                       | standalone client bundle; retain same-origin catalog API and loading/error behavior                        |
| Auth           | sign-in, sign-up, MFA                                                | parse query client-side; browser Supabase auth; exact callback and fresh MFA checks                        |
| Member shells  | home, library, plays, recommendations, profile, settings, onboarding | client auth/MFA gate for UX; API and RLS remain fail-closed; never embed user state                        |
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
4. Gateway proxying is allowlisted and fail-closed; staging never defaults to production.
5. Mutations retain same-origin/CSRF controls, rate limits, audit behavior and `private, no-store` responses.
6. Public-profile/social artifacts contain only the privacy projection current at generation time and require deterministic invalidation.

## Implementation phases and gates

1. **Static packaging spike:** build/package the five verified SSG routes, dry-run gateway bundle, assert no Next runtime/Flight/image optimizer dependency.
2. **Local gateway acceptance:** static headers/redirects, dynamic fail-closed behavior, cookie/redirect proxy tests and browser rendering without hydration.
3. **Isolated remote staging:** create `boardgametaste-free.*.workers.dev` only after review; use a dedicated non-production backend and synthetic accounts.
4. **Hosted measurement:** static routes must show no Worker invocation; gateway p95 CPU ≤8 ms and zero 1102.
5. **Client-shell migration:** discovery, auth and member shells in small reviewable groups.
6. **API decomposition:** move only measured thin routes; preserve compatibility backend for heavy operations.
7. **Background/pre-generation:** social cards, BGG hydration and Cron with privacy/idempotency evidence.
8. **Production decision:** only after full auth/MFA/privacy/mutation/browser parity and rollback evidence.

## Current execution boundary

- New branch/worktree and local POC files are allowed.
- The existing `boardgametaste` Worker, Vercel production, Supabase callback/settings, DNS, repository name and Cron are unchanged.
- Do not deploy the new gateway until `DYNAMIC_ORIGIN` is an explicitly approved non-production backend.

## Local POC evidence — 2026-08-21

- `cf:free:static:build` produced the 5 allowlisted routes plus `404.html`, metadata, CSS/fonts and attribution assets: 18 files / 188,913 bytes.
- Packaged HTML contains no `self.__next_f`, external script source or `/_next/image` URL. The manifest records `nextClientRuntime: false` and one CSP hash for the retained streaming reveal helper.
- Wrangler dry-run read the static collection successfully; the gateway script is 2.50 KiB raw / 1.25 KiB gzip.
- Real Chromium navigation rendered the complete landing and privacy pages. The document contained one inline non-Flight script, zero hidden streaming containers and zero browser console errors.
- Landing loaded only the document, CSS, font and icon/attribution assets. No Next JavaScript chunk or API request was made.
- `/__edge/health` returned 200/`no-store` with `dynamicOriginConfigured: false`; `/api/health` returned the intentional 503/`no-store` fail-closed response.
- Local Wrangler accepted all 3 redirect rules and 3 header rules. No remote Worker, secret, callback, Cron or DNS change was made.
