# BoardgameTaste Cloudflare Workers Free Migration Plan

- วันที่ตรวจสอบ: 2026-08-20; อัปเดตผล hosted Free validation: 2026-08-21
- ฐานโค้ด: `origin/master` ที่ commit `09eac9f`
- worktree: `C:\Users\anuch\OneDrive\เอกสาร\Codex\Project\boardgametaste-cloudflare`
- branch: `cloudflare/boardgametaste-free-migration`

เอกสารนี้เริ่มจาก planning phase และอัปเดตด้วยผล implementation ใน worktree แยก ปัจจุบัน branch ถูก push, มี draft PR และ deploy Worker staging แล้ว โดย append เฉพาะ callback URL ของ staging ใน Supabase Auth allowlist และคง Vercel production ไว้ ไม่มี DNS/custom-domain change, production traffic cutover, Vercel removal, GitHub repository rename หรือ Cron Trigger การตรวจ baseline ก่อนแก้ไขได้ผลดังนี้:

- `npm ci`: ผ่าน; npm รายงานช่องโหว่ระดับ high 4 รายการ แต่ไม่ได้รัน auto-fix เพราะอาจเปลี่ยน dependency นอกขอบเขต
- `npm run lint`: ผ่าน
- `npm run typecheck`: ผ่าน
- `npm test`: ผ่าน 35 test files / 135 tests
- `npm run build`: ผ่านด้วย Next.js 16.2.11; output มี `ƒ Proxy (Middleware)` และ protected pages หลายหน้าเป็น SSG
- ยังไม่ได้รัน Playwright, local Supabase/pgTAP หรือ OpenNext build ใน planning phase

สถานะ implementation ณ วันที่เดียวกัน:

- เพิ่ม OpenNext/Cloudflare/Wrangler scaffold, technical slug `boardgametaste`, platform-neutral hosted validation, Images/assets bindings, custom scheduled handler และ Linux CI dry-run gate แล้ว
- แทน Node `proxy.ts` ด้วย Edge-compatible `middleware.ts` สำหรับ locale/cookie refresh และเพิ่ม fail-closed identity/MFA server boundary ให้หน้าสมาชิกทุกหน้า พร้อม `dynamic = "force-dynamic"`
- `npm run check` ผ่านครบ: lint, main/Worker typecheck, Vitest 38 test files / 149 tests และ Next Webpack production build; protected pages ทั้งหมดเป็น dynamic
- Playwright fixture suite ผ่าน 80 tests บน Chromium, mobile Chrome, Firefox และ WebKit; 8 tests ถูก skip ตามเงื่อนไขเดิมสำหรับ performance และ real-Supabase mode
- OpenNext bundle สร้างสำเร็จจากสำเนาชั่วคราวนอก OneDrive โดยใช้ workaround เฉพาะ local Windows สำหรับสิทธิ์ symlink; Wrangler dry-run แบบ minify รอบล่าสุดวัดได้ 7,987.71 KiB raw / 2,417.13 KiB gzip และ project guardrail คำนวณได้ 2.36 MiB (< 2.75 MiB)
- Turbopack bundle วัดได้ 3,045.03 KiB gzip ซึ่งชิด Free limit เกินไป จึงใช้ `next build --webpack`; Linux CI เป็น acceptance environment ตามข้อจำกัด Windows ของ OpenNext
- local workerd พิสูจน์ว่า direct `sharp` import ล้มเหลว จึงย้าย avatar validation/resize/transcode และ WebP normalization ไป Cloudflare Images binding โดยคง lazy `sharp` fallback สำหรับ Vercel; local Worker smoke รอบสุดท้ายผ่าน health, private-cache member fixture page และ PNG share-card 200,973 bytes
- audit หลังติดตั้ง dependency รายงาน 3 transitive high findings (`nanoid`, `brace-expansion`, `js-yaml`) และ 0 critical; ไม่ได้ auto-fix เพราะต้อง review dependency updates แยกจาก migration
- Linux CI รอบแรกพบ npm optional-dependency lockfile regression ที่ตรงกับ [npm/cli#9846](https://github.com/npm/cli/issues/9846); regenerate lockfile จาก clean directory และ pin npm 11.13.0 แล้ว รอบล่าสุดของ commit `0f13187` คือ [GitHub Actions 32397814486](https://github.com/anucha143/boardgame-taste/actions/runs/32397814486) ผ่านครบทั้ง quality, Cloudflare bundle, browser matrix และ Supabase/pgTAP/real-Supabase journey
- Cloudflare account preflight ยืนยันว่าไม่มี Worker หรือ custom domain เดิม และสร้าง account subdomain `anucha143` แล้ว URL staging ที่แน่นอนคือ `https://boardgametaste.anucha143.workers.dev`
- Hosted Supabase `uri_allow_list` ถูก append callback Cloudflare แล้วและอ่านกลับมายืนยันว่าคง production `site_url`/Vercel callback เดิมครบ; ไม่มี provider, SMTP หรือ database change
- exact-URL OpenNext build จาก commit `0f13187` ผ่าน และ Wrangler dry-run/minify วัดได้ 2,412.74 KiB gzip หรือ 2.36 MiB ตาม project guardrail; ไม่พบ build-only placeholder ใน `.open-next`/`.next`
- deploy Worker `boardgametaste` สำเร็จที่ `https://boardgametaste.anucha143.workers.dev`; active secret-change version คือ `27a49ac3-43b5-4c86-a0c1-324d248d29a0` และมี secret binding ครบ 9 ชื่อโดยไม่บันทึกค่าใน Git
- remote smoke ผ่าน shallow/deep health, security headers, anonymous protected-route denial, static assets และ Cloudflare Images optimizer; deep health ยืนยัน Supabase database `ok` โดยไม่มี production write
- Workers telemetry พบ `exceededCpu` ซ้ำใน landing SSR, protected shell, share-card และ OpenGraph image; controlled warm run ของ `/en` ผ่านครั้งแรกที่ 47 ms CPU แล้วครั้งถัดไปถูกตัดที่ 10 ms เป็น 503 จึงตัดสิน **Free plan no-go** ก่อนเปิด Cron หรือ mutable hosted tests

Compatibility snapshot ที่ตรวจจาก lockfile และ npm registry วันที่ข้างต้น:

| Package                          |                                      Version |
| -------------------------------- | -------------------------------------------: |
| Next.js                          |                                      16.2.11 |
| React / React DOM                |                                       19.2.7 |
| `@supabase/ssr`                  |                                       0.12.0 |
| `@supabase/supabase-js`          |                                      2.111.0 |
| `sharp`                          |                                       0.35.3 |
| `fast-xml-parser`                |                                       5.10.1 |
| current `@opennextjs/cloudflare` | 1.20.2; peer range includes `next >=16.2.11` |
| current Wrangler                 |                                      4.124.0 |

เอกสารทางการหลักที่ใช้ตัดสินใจ: [Cloudflare Next.js/OpenNext guide](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/), [OpenNext Cloudflare support matrix](https://opennext.js.org/cloudflare), [Next.js 16 Proxy](https://nextjs.org/docs/app/api-reference/file-conventions/proxy), [Workers limits](https://developers.cloudflare.com/workers/platform/limits/), [Wrangler configuration](https://developers.cloudflare.com/workers/wrangler/configuration/), [Supabase SSR client guidance](https://supabase.com/docs/guides/auth/server-side/creating-a-client)

## 1. Executive Summary

คำตัดสินหลังวัดจริง: **not currently viable on Cloudflare Workers Free**

BoardgameTaste deploy ผ่าน OpenNext และทำงานบางเส้นทางบน Cloudflare ได้โดยคง Next.js, Supabase Auth/PostgreSQL/Storage/RLS และ BGG adapter เดิมไว้ แต่ Workers Free ใช้กับ workload ปัจจุบันอย่างเชื่อถือไม่ได้ แม้ bundle, startup, health, static assets และ Images binding จะผ่านก็ตาม เหตุผลที่ตรวจพบมีดังนี้:

1. Next.js 16 บังคับ `proxy.ts` ให้ใช้ Node.js runtime แต่ OpenNext ยังระบุว่า Node.js Middleware ไม่รองรับ Migration นี้จึงย้าย authentication/MFA authorization ไปยัง fail-closed server boundary สำเร็จแล้ว และคง middleware ไว้เฉพาะ session refresh/locale behavior ที่เป็น Edge-compatible [Next.js ระบุว่า Proxy ใช้ Node.js runtime และเปลี่ยนไม่ได้](https://nextjs.org/docs/app/api-reference/file-conventions/proxy); [Cloudflare ระบุว่า Node.js in Middleware ยังไม่รองรับ](https://developers.cloudflare.com/workers/framework-guides/web-apps/nextjs/)
2. Workers Free จำกัด CPU 10 ms ต่อ HTTP request และต่อ Cron Trigger ขณะที่ telemetry จริงวัด landing SSR 47–59 ms, sign-in 37 ms, protected shell 36–48 ms, `next/image` 23 ms และ share-card สูงสุด 1,251 ms; หลังใช้ isolate ต่อเนื่อง Cloudflare ตัดหลายคำขอที่ 10 ms ด้วย outcome `exceededCpu`/HTTP 503 ตาม [Workers limits](https://developers.cloudflare.com/workers/platform/limits/)
3. การแก้เฉพาะ social image ยังไม่พอ เพราะ landing/auth/protected SSR ก็เกินเพดาน Free อยู่แล้ว การลด OpenNext/Next SSR ทั้งระบบให้ต่ำกว่า 10 ms จะเป็นการปรับสถาปัตยกรรมกว้าง ไม่ใช่ remediation ขนาดเล็กตามหลักของ migration นี้

Vercel production จึงต้องคงทำงานและเป็น rollback reference ต่อไป ห้าม cut over traffic ไป Worker นี้ ทางเลือกถัดไปคือใช้ Workers Paid แล้วรัน full parity/cron suite ต่อ หรือออกแบบ static/pre-generated frontend และแยก dynamic SSR/API เป็นโครงการใหม่ที่ผ่าน review; staging Free ปัจจุบันเก็บไว้เพื่อหลักฐานและยังไม่มี Cron/custom domain

## 2. Current Architecture

| Area            | Verified implementation                                                                                                                                                              |
| --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| Web             | Next.js 16 App Router, React 19, TypeScript, Tailwind; modular monolith                                                                                                              |
| Hosting         | Vercel; `vercel.json` เรียก `/api/cron/bgg-refresh` เวลา 03:00 UTC                                                                                                                   |
| Auth/session    | Supabase SSR cookie clients; `src/proxy.ts` refresh ด้วย `getClaims()`, redirect anonymous และ MFA-required users                                                                    |
| Authorization   | API routes ใช้ `getAuthenticatedUser()` ซึ่งเรียก `getUser()` และ fresh AAL; MFA errors fail closed; PostgreSQL RLS เป็น data boundary สุดท้าย                                       |
| Protected pages | `home`, `library`, `plays`, `recommendations`, `profile`, `settings`, `onboarding`, `moderation` พึ่ง Proxy เป็น navigation guard; เฉพาะ moderation มี server-side role check โดยตรง |
| Data            | Supabase PostgreSQL, SQL migrations, generated types และ RLS; ไม่มี ORM เพิ่มเติม                                                                                                    |
| Storage         | Supabase private `avatars` bucket; signed URLs; upload ใช้ `sharp` normalize เป็น WebP                                                                                               |
| Catalog         | BGG XML API2 ผ่าน server adapter; bounded retry/jitter, timeout, response-size cap, concurrency gate และ PostgreSQL cache/index                                                      |
| Rate limiting   | HMAC (`node:crypto`) + PostgreSQL RPC; in-memory fallback เฉพาะ fixture/local                                                                                                        |
| Recommendations | Domain scoring/client flow เดิม; snapshots/feedback ผ่าน authenticated no-store APIs                                                                                                 |
| Public profiles | Privacy-projected RPC, optional signed avatar, request-local React cache; share card ใช้ `ImageResponse` และ `sharp`                                                                 |
| Cron            | protected HTTP route ก้อนเดียว: account purge, hydration queue, cleanup, BGG hot refresh และ discovery hydration                                                                     |
| Health          | shallow public liveness; deep database health ต้อง `HEALTHCHECK_SECRET`; no-store                                                                                                    |
| Cache/privacy   | authenticated APIs ส่วนใหญ่ส่ง `no-store`; public discovery บางกรณีส่ง `s-maxage=60`; BGG upstream fetch ใช้ `no-store` และเก็บ cache ใน PostgreSQL                                  |
| Images          | BGG covers ใช้ `next/image`; private avatars ใช้ plain `<img>` โดยตั้งใจไม่ผ่าน shared optimizer; OG/share-card ใช้ `ImageResponse`                                                  |
| Tests           | Vitest, Playwright, Supabase CLI/pgTAP, catalog integration; GitHub Actions รัน Node 24.10/npm 11.17                                                                                 |

Current request flow:

```text
Browser
  -> Next.js Proxy: locale + Supabase refresh + auth/MFA redirect
  -> page shell / route handler
  -> Supabase Auth client
  -> RLS-protected PostgreSQL or admin-only service path
  -> optional BGG XML API / Supabase Storage
```

## 3. Migration Blockers

### Hard blocker

| Blocker                                                  | Evidence                                | Required resolution                                                                                                                                                           |
| -------------------------------------------------------- | --------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Next.js 16 Node Proxy is unsupported by current OpenNext | `src/proxy.ts`; official support matrix | Replace with Edge-compatible `middleware.ts` for refresh/locale only and enforce auth/MFA again in protected server layout/utilities before any Cloudflare staging acceptance |

### High-risk

| Risk                            | Why it matters                                                                                                                                     | Gate                                                                                                               |
| ------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| 10 ms Free CPU                  | SSR, auth validation, XML parsing, recommendations, `ImageResponse` and cron may exceed it                                                         | Observe per-route CPU and error 1102; do not guess                                                                 |
| 3 MB compressed Worker          | Next/OpenNext plus `sharp` and app dependencies may exceed Free deployment size                                                                    | `wrangler deploy --dry-run --outdir ...`; fail if gzip > 3 MB                                                      |
| `sharp` runtime/bundle behavior | App imports native `sharp` directly in avatar and share-card routes; Node built-ins being supported does not prove a native addon works in workerd | OpenNext build + local workerd + remote staging upload/share-card tests; replace only if demonstrated incompatible |
| Monolithic cron                 | One run performs many Supabase calls plus XML parsing; Free Cron CPU is also 10 ms                                                                 | Initially keep trigger disabled, test manually on non-production data, measure; split only if necessary            |
| Auth relocation                 | Missing one protected page/action could expose a shell or data; MFA must remain fail closed                                                        | Route inventory, server-boundary tests, direct-URL tests, API tests and RLS tests                                  |

### Moderate-risk

- `NEXT_PUBLIC_*` values are needed at build time while Worker bindings/secrets are runtime values; staging must build with its own exact URL.
- `src/lib/env.ts` gates production readiness only on `VERCEL_ENV`; Cloudflare would bypass that validation unless a platform-neutral deployment environment is added.
- `next/image` on OpenNext needs a Cloudflare Images binding or a documented custom-loader/unoptimized decision. OpenNext's compatible optimizer uses Cloudflare Images; the Images Free tier currently allows 5,000 unique transformations/month [OpenNext image guide](https://opennext.js.org/cloudflare/howtos/image), [Images pricing](https://developers.cloudflare.com/images/pricing/).
- `next.config.ts` global headers do not apply to Workers Static Assets; immutable `_next/static` headers need `public/_headers` [OpenNext caching guide](https://opennext.js.org/cloudflare/caching).
- Supabase auth allowlists must contain the exact workers.dev callback before magic-link/OAuth staging tests.
- `x-forwarded-for`/`x-real-ip` behavior must be verified; rate limiting must not collapse all users to `local-development`.

### Low-risk

- `node:crypto`, `Buffer`, streams and `process.env` are supported with the required compatibility setup; still cover with runtime smoke tests [Workers Node.js compatibility](https://developers.cloudflare.com/workers/runtime-apis/nodejs/).
- Static assets and ordinary App Router/Route Handler behavior are supported by OpenNext.
- Supabase HTTP APIs do not require a database driver or Hyperdrive.

Separately, `npm ci` reported four high-severity dependency audit findings. They require a normal dependency/security triage but are not evidence of a Cloudflare-specific incompatibility and must not be auto-fixed inside this migration without review.

## 4. `src/proxy.ts` / Authentication Analysis

### Current behavior

`src/proxy.ts` matches non-API, non-static page requests. It:

1. normalizes missing/legacy locale to `/en`;
2. creates a Supabase SSR client and calls `getClaims()` so expired sessions can refresh and cookies can be copied to the response;
3. redirects anonymous users away from eight protected route segments;
4. calls fresh authenticator assurance and redirects enrolled AAL1 or indeterminate sessions to `/auth/mfa`;
5. fails MFA closed because `requiresMfa()` returns true for errors/missing data.

The data paths are stronger than the page redirect: authenticated APIs call `getAuthenticatedUser()`, moderation checks `is_moderator`, public profiles use a privacy RPC, and RLS limits user tables. Therefore removing Proxy redirects would not automatically bypass every data boundary, but it would remove a relied-upon security/navigation layer and is not acceptable.

### Proposed Cloudflare-compatible boundary

- Rename `src/proxy.ts` to deprecated-but-supported `src/middleware.ts` while Next.js 16 Edge middleware remains necessary for Supabase cookie refresh. Keep only locale handling, `getClaims()` refresh and optional optimistic redirects. Do not make it the authorization boundary.
- Add one shared protected-access server utility and invoke it at the start of all eight protected page trees. Each page is forced dynamic, validates identity with `getClaims()`, fetches fresh AAL, redirects anonymous users to sign-in, redirects MFA-required or indeterminate sessions to MFA, and never renders member content before checks pass. This avoids a noisy route-tree move while preserving URL structure and the same server-boundary property.
- Keep API route checks in `getAuthenticatedUser()` and RLS. Server actions are not currently present; any added later must call the same authorization utility.
- Keep moderation role authorization in the moderation page/API in addition to the shared member boundary.
- Keep auth callback's fresh AAL check before protected-table reads.
- Add tests that simulate AAL lookup error/null and prove a fail-closed result at middleware-independent page, API and database boundaries.

Proposed request flow:

```mermaid
flowchart TD
    B[Browser] --> W[Cloudflare Worker / OpenNext]
    W --> M[Edge-compatible middleware\nlocale + cookie refresh only]
    M --> P{Public or protected route?}
    P -->|Public| R[Page or public route handler]
    P -->|Protected page| L[Shared protected-access server boundary]
    L --> I{Validated identity?}
    I -->|No| S[Redirect to sign-in]
    I -->|Yes| A{Fresh AAL passes?}
    A -->|No / error| F[Redirect to MFA; fail closed]
    A -->|Yes| Z[Authorized page]
    P -->|Protected API/action| H[Server auth utility]
    H --> A2{Identity + AAL + authorization}
    A2 -->|Fail| X[401/403; no-store]
    A2 -->|Pass| D[Supabase RLS / domain service]
```

Security acceptance rule: convenience redirects may fail without exposing data; identity, authorization and MFA checks may not fail open.

## 5. `boardgame-taste` → `boardgametaste` Rename Audit

Search result on `origin/master`: lowercase hyphenated value appears in 31 files; `BoardgameTaste` appears in 26 files; `boardgame_taste` and `BOARDGAME_TASTE` have zero occurrences. The audit below covers every matched file by category.

| Location                                                                                                                                                                                                                                                                                                                                                                                                  | Current value                                 | Meaning                                                                        | Change?                      | Proposed value                                                                       | Risk                                                                                                      |
| --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------- | ------------------------------------------------------------------------------ | ---------------------------- | ------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------- |
| `package.json`, `package-lock.json`                                                                                                                                                                                                                                                                                                                                                                       | `boardgame-taste`                             | npm/private package slug                                                       | Yes                          | `boardgametaste`                                                                     | Low                                                                                                       |
| future `wrangler.jsonc`                                                                                                                                                                                                                                                                                                                                                                                   | none                                          | Worker/workers.dev label                                                       | Add                          | `boardgametaste`                                                                     | Low; exact URL also needs account subdomain                                                               |
| `src/app/api/health/route.ts`                                                                                                                                                                                                                                                                                                                                                                             | `boardgame-taste-web`                         | active service metadata                                                        | Yes                          | `boardgametaste-web`                                                                 | Low; update monitors                                                                                      |
| `src/app/api/me/export/route.ts`, `src/app/[locale]/settings/settings-client.tsx`, `tests/e2e/supabase-mode.spec.ts`                                                                                                                                                                                                                                                                                      | `boardgame-taste-data-export.json`            | active download filename                                                       | Yes                          | `boardgametaste-data-export.json`                                                    | Low; visible filename change                                                                              |
| `src/app/api/profiles/[username]/share-card/route.ts`, `src/components/share-profile.tsx`, `tests/e2e/core-journeys.spec.ts` and corresponding share-card route tests                                                                                                                                                                                                                                     | `*-boardgame-taste.png`                       | active generated filename                                                      | Yes                          | `*-boardgametaste.png`                                                               | Low                                                                                                       |
| `src/modules/catalog/discovery-cursor.server.ts`                                                                                                                                                                                                                                                                                                                                                          | `boardgame-taste:catalog-discovery:v2`        | signed cursor protocol domain                                                  | **No**                       | keep current namespace                                                               | High if changed: invalidates outstanding cursors; hosting rename does not justify protocol-version change |
| `supabase/config.toml` callback entries                                                                                                                                                                                                                                                                                                                                                                   | Vercel URLs                                   | current production/local auth allowlist evidence                               | Keep and add                 | retain Vercel; add exact workers.dev `/en/auth/callback`                             | High if replaced rather than appended                                                                     |
| `supabase/config.toml` `project_id`                                                                                                                                                                                                                                                                                                                                                                       | `BoardgameTaste`                              | local Supabase identity/brand                                                  | No                           | keep                                                                                 | Low                                                                                                       |
| `scripts/verify-production.mjs`                                                                                                                                                                                                                                                                                                                                                                           | Vercel default                                | active production/rollback verifier; already accepts `PRODUCTION_URL` override | No during staging            | keep Vercel default; use override for staging or later rename variable compatibly    | High if default switches before cutover                                                                   |
| Platform-neutral request tests: `src/app/[locale]/auth/callback/route.test.ts`, auth route tests (`magic-link`, `oauth`, `password`, `resend-confirmation`), catalog `discover`/`games` tests, profile share-card tests, `src/lib/supabase/server.test.ts`, `src/modules/profiles/share-card.test.tsx`                                                                                                    | Vercel host                                   | generic URL/origin fixtures, not deployment evidence                           | Yes where host is incidental | neutral `https://boardgametaste.example`; retain separate explicit Vercel parity E2E | Moderate; avoid weakening origin assertions                                                               |
| `docs/AUTH_PROVIDER_SETUP.md`                                                                                                                                                                                                                                                                                                                                                                             | Vercel callback                               | active operational guidance                                                    | Modify, not replace          | document both Vercel production and Cloudflare staging callbacks                     | Low                                                                                                       |
| `docs/NEXT_DEVELOPMENT_ROADMAP.md`                                                                                                                                                                                                                                                                                                                                                                        | canonical technical slug is `boardgame-taste` | active naming guidance                                                         | Yes                          | brand `BoardgameTaste`; app/deploy/file slug `boardgametaste`; repo rename deferred  | Low                                                                                                       |
| Historical evidence: `docs/AGENT_HANDOFF_2026-08-02.md`, `docs/BGG_CATALOG_FEASIBILITY_SPIKE_2026-08-03_EN.md`, both `docs/BGG_FULL_CATALOG_AND_DISCOVERY_PLAN_2026-08-03*`, `docs/BGG_CATALOG_PLAN_1_REVIEW_REMEDIATION_2026-08-04.md`, `docs/RELEASE_EVIDENCE_2026-07-19.md`, `docs/RELEASE_EVIDENCE_2026-07-30.md`                                                                                     | old repository/deploy URL/slug                | point-in-time evidence                                                         | **No**                       | preserve verbatim                                                                    | High audit risk if rewritten                                                                              |
| Human-readable brand files: `README.md`, `src/content/legal.ts`, `src/i18n/messages/en.ts`, `src/i18n/index.test.ts`, `src/components/brand.tsx`, `src/components/legal-page.tsx`, `src/components/profile-view.tsx`, `src/modules/profiles/share-card.tsx`, `src/app/manifest.ts`, public profile page/OG image, landing E2E; brand references in current/historical docs and two SQL migration comments | `BoardgameTaste`                              | public brand/legal prose                                                       | **No**                       | keep `BoardgameTaste`                                                                | High UX/legal risk if blindly changed                                                                     |
| GitHub remote and URLs                                                                                                                                                                                                                                                                                                                                                                                    | `anucha143/boardgame-taste`                   | repository identity                                                            | **No in migration**          | optional later `anucha143/boardgametaste`                                            | High integration risk                                                                                     |

No blind global replacement is allowed. Each rename should be a small commit with related tests.

## 6. File-by-File Migration Plan

| Path                                                                                                                                 | Action                                                                            | Reason / conceptual change                                                                                                                      | Risk                      | Tests                                                                |
| ------------------------------------------------------------------------------------------------------------------------------------ | --------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------- | -------------------------------------------------------------------- |
| `package.json`, `package-lock.json`                                                                                                  | Modify                                                                            | package slug; add pinned OpenNext/Wrangler; scripts `cf:build`, `cf:preview`, `cf:dry-run`, `cf:deploy:staging`; keep normal `build`            | Moderate                  | `npm ci`, all checks, OpenNext build                                 |
| `next.config.ts`                                                                                                                     | Modify                                                                            | initialize OpenNext dev bindings; retain CSP/security headers and remote image allowlist; make image strategy explicit                          | Moderate                  | Next build, OpenNext preview, CSP/image E2E                          |
| `src/proxy.ts`                                                                                                                       | Rename/replace                                                                    | move Edge-compatible refresh/locale behavior to `src/middleware.ts`; remove security reliance on Node Proxy                                     | High                      | locale, cookie refresh, direct protected URL, auth/MFA E2E           |
| `src/lib/supabase/protected-access.server.ts`                                                                                        | Add                                                                               | distinguish unsigned, MFA-required/error and authorized states; central fail-closed page boundary                                               | High                      | focused unit tests including error/null AAL                          |
| protected pages `home`, `library`, `plays`, `recommendations`, `profile`, `settings`, `onboarding`, `moderation`                     | Modify in place; URLs unchanged                                                   | call shared server boundary and force dynamic rendering; retain moderation role check                                                           | High                      | route manifest diff, Playwright journeys, direct API bypass attempts |
| `src/lib/supabase/auth.server.ts` and tests                                                                                          | Modify only as needed                                                             | reuse a common identity/AAL result without turning errors into anonymous success                                                                | High                      | auth unit/route/E2E + RLS                                            |
| `src/lib/env.ts`                                                                                                                     | Modify                                                                            | add platform-neutral `DEPLOYMENT_ENV`; enforce staging/production Supabase/live/secret requirements; retain `VERCEL_ENV` compatibility          | High                      | env matrix unit tests and build failures on missing values           |
| `.env.example`, `.env.test.example`                                                                                                  | Modify                                                                            | document `DEPLOYMENT_ENV`, build/runtime distinction and Cloudflare local values; no real values                                                | Low                       | config parse tests                                                   |
| `.gitignore`                                                                                                                         | Modify                                                                            | ignore `.open-next/`, `.wrangler/`, `.dev.vars*`, dry-run output and generated local secrets                                                    | Low                       | `git status` after build/preview                                     |
| `cloudflare-worker.ts`                                                                                                               | Add                                                                               | custom worker reuses generated fetch handler and adds scheduled event; initial handler invokes existing protected cron logic with Worker secret | High                      | local scheduled route, invalid secret, success/failure/retry logs    |
| `src/app/api/cron/bgg-refresh/route.ts`                                                                                              | Initially keep behavior; later extract orchestration only if measurement requires | Option A has lowest regression risk; preserve account deletion, queue claims, cleanup, retries and auth                                         | High                      | existing + new cron integration tests on disposable data             |
| `src/app/api/me/avatar/route.ts`, share-card route                                                                                   | Modify                                                                            | workerd proved direct `sharp` incompatible; use Images binding for Worker validation/resize/transcode and lazy `sharp` fallback for Vercel      | High                      | malformed/oversize/animated image, WebP, privacy, CPU/memory         |
| `src/components/game-cover.tsx` / image config                                                                                       | Keep component; configure binding                                                 | retain `next/image` behavior via `IMAGES` binding for staging if enabled                                                                        | Moderate                  | visual, format, failure/fallback, transformation quota               |
| slug-active source/test files listed in section 5                                                                                    | Modify in scoped commits                                                          | package/service/generated filename standardization; neutralize incidental Vercel unit-test hosts                                                | Low–Moderate              | unit/E2E filename and origin assertions                              |
| `supabase/config.toml`                                                                                                               | Modify only after exact URL is known and owner approves                           | append workers.dev auth callback; never remove Vercel callback                                                                                  | High                      | sign-up, magic link, OAuth, password and MFA callback                |
| `.github/workflows/ci.yml`                                                                                                           | Modify                                                                            | add Linux OpenNext build/dry-run bundle check; do not auto-deploy from ordinary PRs                                                             | Moderate                  | CI artifact size and build log                                       |
| `.github/workflows/cloudflare-staging.yml`                                                                                           | Add later                                                                         | manual `workflow_dispatch` staging deploy with least-privilege Cloudflare credentials                                                           | High external side effect | approval gate, deployment URL, smoke tests                           |
| `README.md`, `docs/ARCHITECTURE.md`, `docs/OPERATIONS_RUNBOOK.md`, `docs/AUTH_PROVIDER_SETUP.md`, `docs/NEXT_DEVELOPMENT_ROADMAP.md` | Modify                                                                            | document parallel hosting, new request boundary, secrets, metrics, cron and rollback                                                            | Low                       | doc review/links                                                     |
| `scripts/verify-production.mjs`                                                                                                      | Keep default; optionally add `BASE_URL` alias                                     | Vercel remains reference; reuse safely for staging without invoking maintenance by default                                                      | Moderate                  | run shallow/deep against each environment; maintenance opt-in only   |

## 7. Files That Should NOT Change

- `vercel.json` during staging: keep Vercel production and its cron as rollback/reference until an explicit cutover decision.
- Existing Supabase SQL migrations, generated database types, RLS policies and pgTAP tests: no D1/schema rewrite.
- Supabase Auth, PostgreSQL and Storage architecture; do not introduce Cloudflare Access as end-user auth, R2 as avatar storage or Hyperdrive without a demonstrated requirement.
- Catalog domain model, BGG adapter contract, retry/backoff, XML fixtures and PostgreSQL catalog cache.
- Recommendation scoring/domain logic, privacy projection, moderation model and account-deletion database functions.
- `BoardgameTaste` human-readable brand and legal copy.
- Historical release evidence and old immutable URLs.
- Git `origin` and GitHub repository name in this phase.
- `src/modules/catalog/discovery-cursor.server.ts` cursor domain unless a separately versioned protocol migration is approved.

## 8. New Files Required

| File                                                                     | Purpose                                                                                                                                                                                          |
| ------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `wrangler.jsonc`                                                         | source of truth for Worker `boardgametaste`, `.open-next/worker` or custom entrypoint, assets, current compatibility date/flag, `workers_dev`, observability, Images binding and eventually cron |
| `open-next.config.ts`                                                    | minimal `defineCloudflareConfig()`; no R2/KV cache initially because current app has no required runtime ISR/data-cache revalidation                                                             |
| `cloudflare-worker.ts`                                                   | custom fetch + scheduled entrypoint, as supported by [OpenNext custom worker guidance](https://opennext.js.org/cloudflare/howtos/custom-worker)                                                  |
| `src/lib/supabase/protected-access.server.ts`                            | common fail-closed page/API authorization result                                                                                                                                                 |
| `src/lib/supabase/protected-access.server.test.ts`                       | signed-out/AAL1/AAL2/error coverage                                                                                                                                                              |
| `src/lib/image-transform.server.ts`                                      | Cloudflare Images binding transforms with lazy `sharp` fallback for Vercel; avoids eager native module initialization in workerd                                                                 |
| `src/lib/image-transform.server.test.ts`                                 | Images binding validation, resize/transcode and WebP-to-PNG coverage                                                                                                                             |
| `public/_headers`                                                        | immutable cache policy for `/_next/static/*`; no broad page caching                                                                                                                              |
| generated Cloudflare environment types (name chosen by `wrangler types`) | typed `CloudflareEnv` bindings; generated, not handwritten                                                                                                                                       |
| `tsconfig.cloudflare.json`                                               | isolate Worker runtime types from browser DOM types while retaining a separate Worker typecheck                                                                                                  |
| `scripts/check-cloudflare-bundle-size.mjs`                               | enforce a 2.75 MiB gzip project guardrail after Wrangler minification                                                                                                                            |
| optional `.github/workflows/cloudflare-staging.yml`                      | manual staging deploy only after repository changes are reviewed/pushed                                                                                                                          |

R2/KV are deliberately absent. OpenNext says SSR works without cache configuration; R2 is needed when runtime revalidation/incremental cache is required. The current source uses build-time SSG, dynamic SSR and PostgreSQL application caching, so introduce R2 only after a failing cache requirement is observed [OpenNext caching](https://opennext.js.org/cloudflare/caching).

## 9. Environment / Secret Mapping

Never copy values into Git or this report. Staging and production values remain separate.

| Variable                                        | Current class      | Cloudflare staging representation                       | Build/runtime | Notes                                                    |
| ----------------------------------------------- | ------------------ | ------------------------------------------------------- | ------------- | -------------------------------------------------------- |
| `DEPLOYMENT_ENV` (new)                          | non-secret         | Wrangler var `staging`                                  | both          | replaces Vercel-only readiness assumption                |
| `APP_DATA_MODE`                                 | non-secret         | Wrangler var `supabase` for parity staging              | runtime/build | fixture only for local tests                             |
| `NEXT_PUBLIC_SITE_URL`                          | public             | Wrangler var and build env set to exact workers.dev URL | **both**      | never reuse Vercel URL in Cloudflare build               |
| `NEXT_PUBLIC_SUPABASE_URL`                      | public             | Wrangler var and build env                              | both          | safe to expose                                           |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`          | public             | Wrangler var/build env or declared public binding       | both          | not a server secret                                      |
| `NEXT_PUBLIC_SUPPORT_EMAIL`                     | public             | Wrangler var/build env                                  | both          | required by readiness policy                             |
| `BGG_ADAPTER_MODE`                              | non-secret         | Wrangler var `live` for parity staging                  | runtime       | fixture for local tests                                  |
| `LOG_LEVEL`                                     | non-secret         | Wrangler var                                            | runtime       | use structured logs, no PII/token                        |
| `SUPABASE_SERVICE_ROLE_KEY`                     | secret             | `wrangler secret put` / dashboard secret                | runtime       | admin/cron only                                          |
| `RATE_LIMIT_SECRET`                             | secret             | Worker secret                                           | runtime       | do not fall back in staging                              |
| `CATALOG_DISCOVERY_CURSOR_SECRET`               | secret             | Worker secret                                           | runtime       | at least 32 bytes; changing invalidates signatures       |
| `BGG_APPLICATION_TOKEN`                         | secret             | Worker secret                                           | runtime       | live adapter only                                        |
| `CRON_SECRET`                                   | secret             | Worker secret                                           | runtime       | retained even if scheduled handler dispatches internally |
| `HEALTHCHECK_SECRET`                            | secret             | Worker secret                                           | runtime       | deep health only                                         |
| `VERCEL_ENV`                                    | Vercel-specific    | absent on Worker; retained for Vercel compatibility     | runtime       | must not be sole readiness gate                          |
| `PLAYWRIGHT_TEST`, `RUN_SUPABASE_E2E`           | test-only          | CI/test env only                                        | test          | never Worker runtime vars                                |
| `CLOUDFLARE_ACCOUNT_ID`, `CLOUDFLARE_API_TOKEN` | deploy-only secret | local/CI environment, not Worker binding                | deploy        | least privilege; never exposed to app                    |

With a current compatibility date and OpenNext's Node compatibility setup, bindings are exposed through `process.env`; Cloudflare recommends secrets rather than `vars` for sensitive values [environment variables](https://developers.cloudflare.com/workers/configuration/environment-variables/), [Wrangler environments/secrets](https://developers.cloudflare.com/workers/wrangler/environments/).

Hosted bootstrap ใช้ modern Supabase `sb_secret_*` key สำหรับ Worker binding และไม่บันทึกค่า secret ใน repository อย่างไรก็ตามคำสั่ง discovery ของ Supabase CLI เคยแสดง legacy `service_role` JWT ใน local tool transcript แม้ไม่ได้ขอ `--reveal` ให้ถือ legacy JWT นั้นว่า disclosed และวางแผน rotate โดยเร็วใน security maintenance แยกต่างหากหลัง audit ผู้ใช้ key ทั้ง Vercel, CI และงานปฏิบัติการ การ rotate ไม่ได้ทำใน migration นี้เพื่อไม่ให้ production outage

## 10. Cloudflare Free Feasibility

Relevant current Free limits are 100,000 requests/day, 10 ms CPU per HTTP request, 10 ms CPU per Cron Trigger, 128 MB memory, 50 external subrequests/request, 6 simultaneous outgoing connections, 3 MB compressed Worker, 1 second startup, 64 variables and 5 Cron Triggers/account [Workers limits](https://developers.cloudflare.com/workers/platform/limits/).

| Metric                     | Pass                                                          | Warning                      | Fail / action                                                                         |
| -------------------------- | ------------------------------------------------------------- | ---------------------------- | ------------------------------------------------------------------------------------- |
| Compressed bundle          | <= 2.7 MB                                                     | >2.7 to 3 MB                 | >3 MB: cannot deploy on Free; remove/split demonstrated weight or use Paid            |
| Startup                    | <750 ms                                                       | 750–999 ms                   | >=1 s/rejected                                                                        |
| HTTP CPU by critical route | p95 <=8 ms, no limit errors                                   | p95 >8 ms or rare near-limit | repeat 1102/termination or p95 >=10 ms: optimize, move heavy operation, or Paid       |
| Cron CPU                   | p95 <=8 ms                                                    | p95 >8 ms                    | repeat >=10 ms/termination: split/remediate or Paid; do not silently skip maintenance |
| Daily invocations forecast | <80,000                                                       | 80,000–100,000               | >100,000: Free unavailable for forecast load                                          |
| External subrequests       | <=40/request                                                  | 41–50                        | >50: change request orchestration or plan                                             |
| Memory                     | no exceeded-memory events                                     | rising payload/buffer risk   | any reproducible memory termination                                                   |
| SSR latency                | p95 within 20% of Vercel reference                            | 20–50% slower                | >50% slower on critical journey or timeout                                            |
| Supabase/BGG latency       | no material regression after separating network wait from CPU | intermittent tail regression | repeated timeout/user-flow failure                                                    |
| Images                     | <4,000 unique transformations/month forecast                  | 4,000–5,000                  | >5,000 new transformations fail on Images Free; choose reviewed fallback/Paid         |
| Auth/MFA/privacy           | exact parity, zero cache/privacy failure                      | none acceptable              | any fail-open, wrong-user data or shared-cache response is immediate fail             |
| Error rate                 | <0.5% excluding expected 4xx                                  | 0.5–1%                       | >1% or any systematic 1102/1027                                                       |

Workload-specific probes:

- cold/warm `/en`, `/en/games/:id`, public profile and all protected shells;
- catalog search/hot/discover with fresh, stale and miss cache;
- BGG XML response near 1 MB cap and retry cases;
- account export with avatar/history volume representative of upper normal use;
- avatar upload and social card with 4 MB remote image caps;
- cron with 0/12 queued hydration jobs, 0/20 deletion jobs and cleanup rows;
- observe Workers metrics, invocation status, CPU, duration, subrequests and logs. Workers Logs are available on Free with three-day retention and 200,000 log events/day [Workers Logs](https://developers.cloudflare.com/workers/observability/logs/workers-logs/).

Do not recommend Paid until a Fail condition is observed. A Warning produces a remediation/measurement iteration, not an automatic upgrade.

### Hosted observations — Phase 6/7

ช่วงวัด telemetry คือ 2026-08-21 (Asia/Bangkok) บน Worker version ข้างต้น โดยใช้เฉพาะ request แบบ read-only/anonymous ยกเว้น deep health ที่ใช้ secret ชั่วคราวและ query database แบบ read-only:

| Gate                  | Observation                                                                                                                                 | Result                                 |
| --------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------- |
| Compressed bundle     | 2,412.74 KiB gzip / 2.36 MiB; deploy accepted                                                                                               | Pass                                   |
| Startup/runtime       | ไม่มี startup rejection; shallow/deep health และ static assets ตอบได้                                                                       | Pass                                   |
| Critical HTTP CPU     | `/en` 47–59 ms, sign-in 37 ms, protected shell/API 36–48 ms, `/_next/image` 23 ms                                                           | **Fail**                               |
| Repeat enforcement    | controlled `/en` warm run: 200 at 47 ms, next request 503/`exceededCpu` at exactly 10 ms; subsequent request timed out at client after 20 s | **Fail**                               |
| Social images         | share-card 503/`exceededCpu`, maximum observed 1,251 ms CPU; OpenGraph image repeatedly terminated at 10 ms                                 | **Fail**                               |
| Initial remote matrix | 20 invocations: 15 `ok`, 5 `exceededCpu` (25% resource-limit failure)                                                                       | **Fail**                               |
| Supabase latency      | deep health 200/database `ok`; 18 ms CPU and about 985 ms wall time, confirming network wait is separate from CPU                           | Pass for connectivity; CPU warning     |
| Auth/privacy smoke    | anonymous member API 401, deep-health/cron denial 401, private/no-store and security headers present                                        | Pass for non-mutating smoke only       |
| Images                | real BGG cover through `/_next/image` returned JPEG 200 via Images binding                                                                  | Pass functionally; CPU warning         |
| Cron/mutable journeys | Cron trigger remains absent; account/avatar/MFA/deletion/moderation mutations not run against hosted production data                        | Intentionally not run after Free no-go |

Cloudflare documents that an isolate may infrequently run over its configured CPU limit, which explains successful 36–59 ms samples, but consistent overages are terminated. The repeat 503/`exceededCpu` results satisfy this plan's Fail threshold. Route-local optimization of `ImageResponse` would not remediate the core SSR/auth overage. Workers Paid is now an evidence-based option rather than a precaution; its default 30-second CPU budget covers the maximum observed 1.251 seconds, but Paid still requires the full security, MFA, privacy, mutation and Cron acceptance suite before any cutover.

## 11. Test Plan

### Baseline/local

1. `npm ci`, lint, typecheck, Vitest and Next build.
2. `npx supabase start`, database lint, pgTAP, generated types and catalog concurrency.
3. fixture Playwright matrix plus real local-Supabase journey.
4. OpenNext build, Wrangler dry-run size report and local workerd preview.

### Auth/security/privacy

- locale `/` and legacy `/th` redirects;
- sign-up, password, magic link, OAuth callback, sign-out and session refresh;
- direct anonymous request to every protected path;
- enrolled AAL1, valid AAL2, missing session, expired token and AAL API error;
- direct protected API/action access without depending on middleware;
- moderator/non-moderator paths;
- RLS tests, private/unlisted/public profile projection, signed-avatar expiry;
- assert `Cache-Control: private, no-store`/`no-store` on auth, library, plays, recommendations, moderation, export, deletion and avatars;
- verify no service-role/BGG/health/cron/rate-limit/cursor secrets in bundle, responses or logs.

### Critical journeys

Landing, locale, create account, sign in, magic link, session refresh, MFA, onboarding, discovery, game detail, library, play history, recommendations, public/private profile, avatar upload, share/OG image, export, deletion, moderator, shallow/deep health and BGG refresh.

Run the same read-only/browser parity suite against:

- Vercel: `https://boardgame-taste.vercel.app/en`
- Cloudflare: `https://boardgametaste.anucha143.workers.dev/en`

Mutation tests must use isolated/synthetic accounts. Cron/account-deletion testing must not target production records. Visual differences from image optimization must be reviewed explicitly.

### Cloudflare runtime

- exercise every route under `opennextjs-cloudflare preview` and remote staging;
- inspect compressed bundle/startup output;
- capture cold/warm latency and Worker CPU, not only browser duration;
- validate `node:crypto`, Buffer, Web streams, `fast-xml-parser`, `ImageResponse`, `sharp` or its approved replacement;
- local scheduled test via `/cdn-cgi/handler/scheduled`, then remote manual invocation with non-production data;
- Playwright uses staging `baseURL`; production verifier remains non-mutating unless maintenance is explicitly enabled.

## 12. Staging Deployment Plan

1. Implement the technical slug and Cloudflare/OpenNext scaffold in the isolated branch.
2. Resolve Proxy/auth boundary and pass local auth/security tests first.
3. Build on Linux CI because OpenNext documents Windows tooling limitations; local Windows preview is optional, not the acceptance environment.
4. Configure top-level Worker name `boardgametaste`, `workers_dev: true`, exact current compatibility date, static assets and observability. Account subdomain `anucha143` was created on 2026-08-21, so the resulting URL is `boardgametaste.anucha143.workers.dev`; Worker `name` forms the first label [workers.dev](https://developers.cloudflare.com/workers/configuration/routing/workers-dev/).
5. Use minimal `open-next.config.ts`; no R2/KV cache initially.
6. Set public/build values specifically for staging and add secrets without printing them.
7. Add the exact `/en/auth/callback` to the authorized Supabase configuration only after owner approval; keep all Vercel callbacks.
8. Prefer a disposable/staging Supabase project populated by migrations and synthetic data. If the same hosted project must be used, use isolated test accounts, keep automatic cron disabled and obtain explicit approval before any mutable integration test.
9. First deploy has no Cron Trigger. Run shallow/deep health, auth/MFA, privacy, image and E2E checks; collect CPU/bundle/subrequest metrics.
10. Add the custom scheduled handler and local tests. Enable the remote trigger only after its data target and Free CPU result are safe. Cron expressions are UTC and propagate asynchronously [Cron Triggers](https://developers.cloudflare.com/workers/configuration/cron-triggers/).
11. Keep Vercel public and unchanged throughout. Do not configure a custom domain or production route.

Cron strategy: start with **Option A**, a custom OpenNext Worker scheduled handler that dispatches internally to the existing protected HTTP cron route. It preserves one tested orchestration path and `CRON_SECRET`. Option B—calling extracted services directly—is reserved for a measured CPU/dispatch problem and requires equivalent integration tests.

## 13. Production Cutover Plan

Future step only, after all staging gates pass:

1. Freeze unrelated schema changes and verify current app remains backward-compatible with deployed Supabase migrations.
2. Record Vercel deployment ID/URL, Cloudflare Worker version ID, commit SHA, config hashes, allowed callbacks and health evidence.
3. Create a separate production Worker/environment and secrets; never promote by overwriting staging values ad hoc.
4. Run full auth/MFA/privacy/cron parity and Free feasibility gate with production-like synthetic load.
5. Lower DNS TTL before an approved custom-domain cutover; no DNS action is part of this plan execution.
6. Deploy/upload a version, smoke-test its preview URL, then route a controlled percentage if available and useful.
7. Switch only the approved hostname; leave Vercel deployment and Supabase compatibility intact through the rollback window.
8. Monitor errors, CPU, latency, auth failures, BGG status, cron, image transformations and privacy signals continuously.
9. Retire Vercel only in a separate approved task after rollback window and evidence review.

## 14. Rollback Plan

During free staging there is no production traffic on Cloudflare, so rollback means disabling/rolling back the staging Worker while Vercel production continues unchanged.

For future production:

- **Traffic/DNS:** restore the previous Vercel DNS/alias target using recorded values and TTL; keep Vercel deploy warm.
- **Worker:** use `wrangler rollback <version-id>` or dashboard rollback. Worker rollbacks create a new deployment of a prior version; bound resource state is not rolled back [Cloudflare rollbacks](https://developers.cloudflare.com/workers/versions-and-deployments/rollbacks/).
- **Environment:** restore a reviewed version of bindings/secrets by name; never paste values into logs. Version records include code/assets/config, but storage state needs separate handling [versions and deployments](https://developers.cloudflare.com/workers/versions-and-deployments/).
- **Supabase:** avoid hosting-migration schema changes. Keep Vercel and Cloudflare callback URLs during rollback window and preserve RLS/service compatibility.
- **Database:** use forward-compatible fixes; do not assume web rollback reverses SQL/data changes.
- **Cron:** ensure only one production scheduler is enabled at a time. On rollback disable Cloudflare cron before relying on Vercel cron, then verify most recent execution/job locks to avoid duplicate maintenance.
- **Evidence:** verify shallow/deep health, sign-in, MFA, one read/write journey, private profile, cron status and logs after rollback.

## 15. Optional GitHub Repository Rename

Do not rename now. Default sequence: stabilize Cloudflare staging, finish production cutover/rollback window, then perform repository rename as a separate change from `anucha143/boardgame-taste` to `anucha143/boardgametaste`.

Impact checklist:

- update local `origin` in every clone/worktree after GitHub rename;
- verify GitHub redirects but update canonical README/docs/badges/actions links;
- verify Actions permissions, environments and Cloudflare deploy secrets;
- reconnect Vercel/Cloudflare Git integration if provider uses repository identity rather than redirected URL;
- update release automation, external references and clone instructions;
- preserve historical release evidence URLs as point-in-time records, optionally add a note rather than rewriting;
- communicate new clone URL and audit scripts containing GitHub URLs;
- run CI and staging deploy before changing any production integration.

## 16. Recommended Implementation Order

1. **Phase 0 — isolated worktree/branch:** completed locally; no push.
2. **Phase 1 — active technical slug:** package/service/filename/test changes only; preserve brand, cursor protocol, Vercel and history.
3. **Phase 2 — Cloudflare/OpenNext scaffolding:** pinned dependencies, minimal config, ignore/generated types, Linux build and dry-run size.
4. **Phase 3 — auth/proxy compatibility:** Edge middleware for refresh/locale; shared protected-access server boundary on forced-dynamic pages; fail-closed identity/AAL/API/RLS tests.
5. **Phase 4 — runtime compatibility:** workerd preview for crypto/Buffer/XML/`sharp`/ImageResponse/`next/image`; make the smallest demonstrated remediation.
6. **Phase 5 — Cloudflare staging:** owner-approved secrets/callback; workers.dev only; no automatic cron initially.
7. **Phase 6 — E2E + Free measurements:** Vercel parity, CPU/bundle/subrequests/images/auth/privacy/latency.
8. **Phase 7 — remediation:** optimize or split only measured failures; decide Pass/Warning/Fail for Free.
9. **Phase 8 — cron staging:** custom scheduled handler, disposable data, duplicate-run/retry checks, then controlled trigger.
10. **Phase 9 — production readiness/cutover:** future approval, separate production config, rollback evidence and DNS plan.
11. **Phase 10 — optional repository rename:** after staging/cutover stability.
12. **Phase 11 — optional custom domain:** last; not required for workers.dev validation.

Each phase should be a small reviewable commit. After source changes run `graphify update .`.

## 17. Exact Commands and Execution Boundary

Dependency installation, local checks, Playwright fixture journeys, exact-URL OpenNext build, Wrangler dry-run, hosted secret binding, workers.dev deploy, remote smoke and Workers telemetry measurement are complete. Linux CI passed all jobs for commit `0f13187`. The Free-plan CPU gate failed before Cron or mutable hosted journeys, so production cutover remains prohibited.

```powershell
# Executed: update only origin/master ref, then create isolated worktree/branch.
git fetch origin master
git worktree add "C:\Users\anuch\OneDrive\เอกสาร\Codex\Project\boardgametaste-cloudflare" `
  -b cloudflare/boardgametaste-free-migration origin/master

# Executed in the new worktree: baseline and implementation checks.
npm ci
npm run check
npm install --save-exact @opennextjs/cloudflare@1.20.2
npm install --save-dev --save-exact wrangler@4.124.0 esbuild@0.28.2
npm run cf:types
npm run lint
npm run typecheck
npm test
npm run build
npx playwright test

# Executed outside OneDrive in a disposable Windows copy for diagnosis only.
# The dependency symlink workaround was local to that copy and is not source code.
npm run cf:build
npx wrangler deploy --dry-run --minify --outdir .wrangler-dry-run
node scripts/check-cloudflare-bundle-size.mjs .wrangler-dry-run

# Executed successfully in Linux GitHub Actions, including local Supabase integration.
npm run cf:dry-run
npx supabase start
npm run db:lint
npm run db:test
npm run test:catalog-concurrency
npm run db:types
npx playwright test tests/e2e/supabase-mode.spec.ts --project=chromium
npx supabase stop --no-backup

# Proposed local scheduled-handler smoke test while Wrangler preview is running.
curl.exe "http://127.0.0.1:8787/cdn-cgi/handler/scheduled?format=json&cron=0+3+*+*+*"

# Proposed secret setup: run interactively; values are never embedded in command history/docs.
npx wrangler secret put SUPABASE_SERVICE_ROLE_KEY
npx wrangler secret put RATE_LIMIT_SECRET
npx wrangler secret put CATALOG_DISCOVERY_CURSOR_SECRET
npx wrangler secret put BGG_APPLICATION_TOKEN
npx wrangler secret put CRON_SECRET
npx wrangler secret put HEALTHCHECK_SECRET

# Proposed staging deploy only after review/owner approval and all predeploy gates.
npm run cf:deploy:staging
npx wrangler deployments list
npx wrangler tail boardgametaste

# Staging smoke; maintenance remains disabled by default.
$env:PRODUCTION_URL = "https://boardgametaste.anucha143.workers.dev"
node scripts/verify-production.mjs
Remove-Item Env:PRODUCTION_URL

# Required graph maintenance after source-code changes.
graphify update .

# Final safety checks; still no push/PR in this task.
git status --short --branch
git diff --check
git diff --stat origin/master...HEAD
```

Do not run `RUN_PRODUCTION_MAINTENANCE=1` against either hosted environment until the exact data target, duplicate scheduler state and operator approval have been confirmed.

## 18. Decision Gate

There are no unresolved local scaffold or bundle blockers. The Node Proxy incompatibility has been remediated with Edge refresh middleware plus forced-dynamic, fail-closed server page checks, and the minified Webpack bundle passed the size guardrail. Hosted gate status:

- **Passed:** clean Linux CI, OpenNext build, 2.36 MiB bundle, workers.dev deploy, hosted bindings, shallow/deep health, static assets, Images binding และ non-mutating auth/privacy smoke;
- **Passed:** Supabase callback append โดยคง production site URL/Vercel callbacks และไม่มี database/provider/SMTP change;
- **Failed:** repeat `exceededCpu`/503 บน landing, protected shell และ social images; Free plan ไม่ผ่านเกณฑ์ critical-route CPU/error rate;
- **Phase 7 reviewed:** การ offload social image อย่างเดียวไม่แก้ core SSR/auth ที่ 36–59 ms; ไม่ทำ broad rewrite เพียงเพื่อบีบ Next/OpenNext ทั้งระบบให้ต่ำกว่า 10 ms;
- **Stopped safely:** ไม่มี Cron Trigger, mutable hosted tests, DNS/custom domain, repository rename หรือ production traffic cutover; Vercel ไม่เปลี่ยนและยังเป็น production/rollback reference;
- **Owner decision required:** เลือกทดลอง Workers Paid พร้อม full acceptance suite หรือเปิดโครงการออกแบบ static/split architecture แยกต่างหาก;
- **Security follow-up:** rotate disclosed legacy Supabase JWT หลัง audit consumers; Worker staging ใช้ modern secret key และไม่มีค่า secret ใน Git

```text
FREE PLAN NO-GO — OWNER DECISION REQUIRED
```
