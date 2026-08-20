# Task: Plan a Safe Migration of BoardgameTaste from Vercel to Cloudflare Workers Free

You are working on my existing local repository for **BoardgameTaste**.

The current GitHub repository is:

`anucha143/boardgame-taste`

The current default branch is:

`master`

The project currently uses:

- Next.js 16
- TypeScript
- React
- Tailwind CSS
- Supabase Auth
- Supabase PostgreSQL
- Supabase Storage
- Supabase RLS
- BoardGameGeek XML API2
- Vercel for the current deployment
- protected Next.js routes
- Supabase session refresh
- MFA/AAL protection
- scheduled BGG refresh / maintenance jobs
- Vitest
- Playwright
- Supabase CLI tests

The goal is to prepare a migration from Vercel to **Cloudflare Workers using OpenNext**, initially using the **Cloudflare Free plan** and a free `workers.dev` staging URL.

The production Vercel deployment must remain untouched until Cloudflare staging has been fully tested.

---

# CRITICAL SAFETY REQUIREMENTS

Do NOT work directly on `master`.

Do NOT overwrite my existing local working directory.

Do NOT reset, stash, discard, clean, or delete any existing uncommitted work.

Do NOT force checkout.

Do NOT force push.

Do NOT push anything to GitHub yet.

Do NOT create a Pull Request yet.

Do NOT modify production DNS.

Do NOT remove the existing Vercel deployment.

Do NOT purchase or configure a custom domain yet.

Do NOT migrate Supabase PostgreSQL to D1.

Do NOT migrate Supabase Auth.

Do NOT migrate Supabase Storage to R2.

Do NOT expose or print any production secret.

Do NOT replace the existing architecture simply because Cloudflare has an equivalent product.

The first objective is:

**isolate the migration, understand the current codebase, and produce an implementation plan before performing the migration.**

---

# STEP 0 — READ PROJECT INSTRUCTIONS FIRST

Before analyzing or modifying the repository:

1. Read `AGENTS.md`.
2. Read all applicable nested AGENTS/instruction files.
3. Respect the repository's existing development instructions.
4. This repository contains a Graphify knowledge graph.

Because this is a codebase architecture task, follow the Graphify instructions.

If `graphify-out/graph.json` exists, start with targeted queries such as:

```bash
graphify query "deployment architecture Vercel Next.js Supabase"
graphify query "authentication session proxy MFA protected routes"
graphify query "cron BGG refresh scheduled work"
graphify query "rate limiting server Node crypto"
graphify query "Next.js image optimization"
```

Use `graphify path` and `graphify explain` where useful.

Do not replace Graphify analysis with a giant blind grep unless Graphify cannot answer the question.

---

# STEP 1 — PROTECT THE ORIGINAL LOCAL PROJECT

First inspect:

```bash
git status --short --branch
git remote -v
git branch --all
git worktree list
```

Confirm the current default/base branch.

The expected base branch is:

`master`

Create a completely isolated migration branch:

`cloudflare/boardgametaste-free-migration`

Prefer creating it in a **separate Git worktree** so the original project directory remains unchanged.

Preferred conceptual structure:

```text
existing folder
boardgame-taste/
    master
    untouched

new isolated folder
boardgametaste-cloudflare/
    cloudflare/boardgametaste-free-migration
```

A likely command is similar to:

```bash
git worktree add ../boardgametaste-cloudflare \
  -b cloudflare/boardgametaste-free-migration \
  origin/master
```

However, inspect the repository/remotes first and use the correct command for the actual environment.

If the migration branch already exists, do NOT overwrite or reset it.

If the original working tree contains uncommitted changes, leave them completely untouched.

After creating the worktree, perform all migration-related analysis and eventual implementation **only inside the new worktree**.

---

# STEP 2 — RENAME TECHNICAL PROJECT SLUG

I want to standardize the new project/deployment slug from:

`boardgame-taste`

to:

`boardgametaste`

But DO NOT perform a blind global find-and-replace.

Audit every occurrence of:

```text
boardgame-taste
boardgame_taste
BoardgameTaste
BOARDGAME_TASTE
boardgame-taste.vercel.app
```

Classify each occurrence before changing it.

Create a table containing:

| Location | Current value | Meaning | Change? | Proposed value | Risk |
|---|---|---|---|---|---|

Examples that may need changing:

- `package.json` package name
- Cloudflare Worker name
- deployment/service slug
- future `workers.dev` URL
- test expectations
- generated filenames
- health/service metadata
- verification scripts
- share/export filenames
- local project/worktree naming
- documentation describing the current deployment
- CI configuration
- canonical site URL examples

Potential target values:

```text
package/app slug:
boardgametaste

Cloudflare Worker:
boardgametaste

staging URL:
https://boardgametaste.<cloudflare-account-subdomain>.workers.dev/en
```

Preserve the human-readable brand:

`BoardgameTaste`

unless there is a specific reason to change it.

## Historical information

Do NOT rewrite historical release evidence or old deployment records merely to make them look current.

For example, an old document proving that:

`https://boardgame-taste.vercel.app`

was the production deployment at that time should generally remain historical evidence.

Instead distinguish between:

- current configuration
- desired future configuration
- historical evidence

---

# STEP 3 — DO NOT RENAME THE GITHUB REPOSITORY YET

The remote GitHub repository is currently:

`anucha143/boardgame-taste`

Do NOT rename the GitHub repository during this planning phase.

Instead add a separate section to the plan:

## Optional GitHub Repository Rename

Evaluate eventually renaming:

`anucha143/boardgame-taste`

to:

`anucha143/boardgametaste`

Identify potential impact on:

- local `origin`
- GitHub Actions
- badges
- documentation links
- deployment integrations
- Cloudflare Git integration
- external references
- scripts containing repository URLs
- release evidence
- cloned repositories

Recommend when this rename should happen in the migration sequence.

The default recommendation should favor:

**migrate application/deployment safely first, rename the remote repository separately after staging is stable.**

---

# STEP 4 — UNDERSTAND THE CURRENT ARCHITECTURE

Read at minimum:

```text
README.md
AGENTS.md
package.json
package-lock.json
next.config.ts
src/proxy.ts
docs/ARCHITECTURE.md
docs/OPERATIONS_RUNBOOK.md
.env.example
.github/workflows/*
supabase/config.toml
```

Then inspect relevant modules for:

```text
authentication
MFA
Supabase SSR
catalog / BGG adapter
rate limiting
cron
health checks
image handling
public profile
recommendations
account export
account deletion
moderation
```

Do not assume the existing architecture from documentation alone.

Validate documentation against actual source code.

---

# STEP 5 — VERIFY CLOUDFLARE SUPPORT FROM CURRENT PRIMARY DOCUMENTATION

This migration depends on rapidly changing platform compatibility.

Do not rely only on prior knowledge.

Check current official documentation for:

- Cloudflare Workers
- OpenNext Cloudflare adapter
- Next.js
- Supabase where relevant

Pay particular attention to the exact currently installed Next.js version.

The project currently targets Next.js 16.

Investigate current support for:

- App Router
- React Server Components
- SSR
- SSG
- ISR
- Route Handlers
- Server Actions
- streaming
- `next/image`
- Node.js compatibility
- `node:crypto`
- `Buffer`
- middleware
- Next.js 16 `proxy.ts`
- Cloudflare Workers Free limits
- Cron Triggers
- Worker secrets/environment variables
- cache behavior
- Workers observability

Provide links/sources in the planning report.

---

# STEP 6 — TREAT `src/proxy.ts` AS A HIGH-RISK AREA

Inspect the current `src/proxy.ts` carefully.

It currently participates in important behavior including:

- locale routing
- Supabase session refresh
- authentication checks
- protected-route redirects
- MFA/AAL enforcement

Determine whether the current OpenNext Cloudflare version fully supports this exact Next.js 16 Proxy implementation.

Do NOT remove security checks merely to make deployment succeed.

If Proxy is not supported or is inappropriate as the authorization boundary, design a replacement architecture.

Evaluate moving security-sensitive authorization into server-side boundaries such as:

- protected layouts
- server-side auth utilities
- route handlers
- server actions
- domain service authorization
- server components where appropriate

Preserve **fail-closed MFA behavior**.

The migration must not make protected data accessible simply because a routing guard has been relocated.

Separate:

1. convenience redirects / locale routing
2. authentication
3. authorization
4. MFA enforcement

Do not assume they need to remain in one file.

Provide a proposed request flow diagram.

Example concept:

```text
Browser
   ↓
Cloudflare Worker / Next.js
   ↓
locale handling
   ↓
protected server boundary
   ↓
Supabase session validation
   ↓
MFA / AAL validation
   ↓
authorization
   ↓
page / server action / API
```

---

# STEP 7 — TARGET ARCHITECTURE

The intended initial architecture is:

```text
Browser
   ↓
Cloudflare
   ↓
Workers / OpenNext
   ↓
Next.js
   ├── Supabase Auth
   ├── Supabase PostgreSQL
   ├── Supabase Storage
   └── BoardGameGeek XML API2
```

For the first Cloudflare migration:

KEEP:

```text
Supabase Auth
Supabase PostgreSQL
Supabase Storage
RLS
SQL migrations
BGG adapter
domain modules
existing recommendation logic
existing user data
```

DO NOT prematurely introduce:

```text
D1
Durable Objects
Queues
KV
Hyperdrive
R2 as application storage
Cloudflare Access as user authentication
```

An additional Cloudflare product is allowed only if it solves a demonstrated requirement.

If OpenNext needs or strongly benefits from R2/KV for framework cache behavior, explain exactly why before recommending it.

---

# STEP 8 — CLOUDFLARE FREE-FIRST STRATEGY

The objective is to test the application without paying first.

Initial deployment target:

```text
https://boardgametaste.<account-subdomain>.workers.dev/en
```

Current production stays on:

```text
https://boardgame-taste.vercel.app/en
```

We want them available simultaneously:

```text
Vercel
production / rollback reference

Cloudflare Workers Free
staging / migration candidate
```

Do not switch production traffic yet.

Evaluate whether Cloudflare Workers Free is sufficient for this application's actual workloads.

Pay special attention to:

- SSR CPU consumption
- Supabase authentication
- MFA validation
- BGG XML parsing
- recommendations
- account export
- social/share image generation
- cron/maintenance work
- Next.js bundle size
- Worker subrequests

Do not estimate only from documentation.

The implementation plan must include a way to measure the actual runtime behavior after staging deployment.

---

# STEP 9 — CLOUDFLARE CONFIGURATION PLAN

Identify all files that would likely need to be added or modified.

Expected candidates may include:

```text
wrangler.jsonc
open-next.config.ts
package.json
package-lock.json
next.config.ts
src/proxy.ts or replacement auth architecture
.gitignore
.env.example
.github/workflows/*
docs/ARCHITECTURE.md
docs/OPERATIONS_RUNBOOK.md
README.md
```

Do not assume every file must change.

Provide a file-by-file matrix:

| File | Add/Modify/Keep | Purpose | Exact conceptual change | Risk |
|---|---|---|---|---|

Use current officially documented configuration syntax.

Prefer `wrangler.jsonc` if current Cloudflare recommendations support it.

Do not invent deprecated Wrangler/OpenNext settings.

---

# STEP 10 — ENVIRONMENT VARIABLES AND SECRETS

Inventory all environment variables.

Classify:

```text
public
server-only secret
build-time
runtime
test-only
Vercel-specific
Cloudflare-specific
```

Likely important variables include:

```text
NEXT_PUBLIC_SITE_URL
NEXT_PUBLIC_SUPABASE_URL
NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY
NEXT_PUBLIC_SUPPORT_EMAIL

SUPABASE_SERVICE_ROLE_KEY
RATE_LIMIT_SECRET
CATALOG_DISCOVERY_CURSOR_SECRET
BGG_APPLICATION_TOKEN
CRON_SECRET
HEALTHCHECK_SECRET
```

Do not print actual secret values.

Design how each value will be represented on Cloudflare.

For staging, `NEXT_PUBLIC_SITE_URL` should eventually correspond to the Cloudflare staging URL, not production Vercel.

Production values must remain untouched.

---

# STEP 11 — CRON / SCHEDULED WORK

Inspect:

`/api/cron/bgg-refresh`

and all services invoked from it.

Determine the safest initial strategy.

Prefer minimal behavioral change.

Evaluate:

### Option A

Cloudflare Cron Trigger
→ protected HTTP cron endpoint
→ existing application logic

versus

### Option B

Cloudflare scheduled handler
→ shared service functions directly

For initial migration, favor the option with the lowest regression risk.

Preserve:

- account deletion processing
- BGG hydration/refresh
- cleanup
- retry semantics
- Supabase admin authorization
- `CRON_SECRET` or equivalent protection where still needed

---

# STEP 12 — CACHE AND PRIVACY

Do NOT use broad `Cache Everything`.

Classify routes into:

### Safe to cache aggressively

- hashed static assets
- framework static assets
- public immutable assets

### Potentially cacheable with explicit policy

- public game metadata
- public game pages
- public profiles if privacy invalidation is correct

### Never shared-cache

- authenticated user data
- account settings
- library
- plays
- recommendations containing user-specific data
- moderation
- account export
- auth
- MFA
- deletion requests

Honor existing `Cache-Control: no-store` semantics.

Verify that migration cannot accidentally cache private responses at Cloudflare edge.

---

# STEP 13 — IMAGE HANDLING

Audit all uses of:

```text
next/image
sharp
BGG image URLs
Supabase avatars
profile/share-card generation
```

Determine how OpenNext/Cloudflare should handle Next.js image optimization.

Do not silently degrade image behavior.

Compare:

- current behavior
- Cloudflare-compatible behavior
- cost/free-tier implications
- security/privacy implications

---

# STEP 14 — TEST STRATEGY

Reuse the repository's existing tests instead of replacing them.

Before considering Cloudflare staging successful, plan to run the relevant existing checks such as:

```bash
npm ci
npm run lint
npm run typecheck
npm test
npm run build
```

and database/E2E checks documented by the repository.

Also plan Cloudflare-specific verification.

Critical user journeys include at least:

```text
landing page
locale redirects
create account
sign in
magic link
session refresh
MFA
onboarding
game discovery
game detail
library
play history
recommendations
public/private profile
avatar upload
share/social image
data export
account deletion
moderator flow
health endpoint
deep health endpoint
BGG catalog refresh
```

Test both:

```text
Vercel reference deployment
Cloudflare staging deployment
```

Behavior should match unless the migration plan explicitly documents an intentional difference.

---

# STEP 15 — FREE PLAN VALIDATION

Create a Cloudflare Free validation checklist.

Include at minimum:

```text
Worker bundle size
CPU time
invocations
subrequests
error rate
SSR latency
cold/warm behavior
Supabase latency
BGG latency
cron execution
image handling
authentication/MFA behavior
```

Define:

### Pass

Cloudflare Free is sufficient.

### Warning

Free works but is near practical limits.

### Fail

Workers Paid is needed.

Do not recommend upgrading merely as a precaution.

Base the decision on observed staging metrics.

---

# STEP 16 — ROLLBACK STRATEGY

The Vercel production deployment must remain the fallback during migration.

Design rollback before cutover.

During the free staging phase, rollback is trivial because production has not moved.

For the eventual production cutover, identify:

- DNS rollback
- Worker rollback
- environment rollback
- deployment version rollback
- Supabase compatibility
- database migration compatibility

Avoid database changes during the hosting migration unless absolutely required.

---

# STEP 17 — DO NOT MODIFY PRODUCTION YET

For this first task, your deliverable is primarily the **migration plan**.

You may:

- inspect files
- inspect history
- use Graphify
- inspect dependency versions
- create the isolated local branch/worktree
- run read-only diagnostic commands
- run existing tests if they do not mutate production
- research current official documentation

Do NOT yet:

- change production code on `master`
- push the branch
- deploy production
- delete Vercel
- modify DNS
- change Supabase production configuration
- rename the GitHub repository
- buy a domain
- rotate secrets
- expose secrets

---

# REQUIRED FINAL DELIVERABLE

Produce a detailed report with these exact sections:

## 1. Executive Summary

Is Cloudflare Workers Free technically viable for BoardgameTaste?

State:

- likely viable
- viable with changes
- not currently viable

and explain why.

## 2. Current Architecture

Summarize the verified architecture from source code.

## 3. Migration Blockers

Separate:

- hard blocker
- high-risk
- moderate-risk
- low-risk

## 4. `src/proxy.ts` / Authentication Analysis

Explain current behavior and proposed Cloudflare-compatible architecture.

## 5. `boardgame-taste` → `boardgametaste` Rename Audit

Provide every relevant category and file.

Explicitly distinguish historical references from active configuration.

## 6. File-by-File Migration Plan

For every file that needs changes:

```text
path
reason
conceptual change
risk
tests
```

## 7. Files That Should NOT Change

Explicitly identify stable parts of the architecture.

## 8. New Files Required

For example Cloudflare/OpenNext configuration.

## 9. Environment / Secret Mapping

Vercel → Cloudflare mapping.

Never print secret values.

## 10. Cloudflare Free Feasibility

List relevant Free-plan constraints and how they will be tested.

## 11. Test Plan

Include unit, integration, database, E2E, runtime, auth and privacy testing.

## 12. Staging Deployment Plan

Target:

`boardgametaste.<account-subdomain>.workers.dev`

Do not require a purchased domain.

## 13. Production Cutover Plan

Future step only.

## 14. Rollback Plan

Explain how the Vercel deployment remains available during migration.

## 15. Optional GitHub Repository Rename

Plan eventual:

`anucha143/boardgame-taste`
→
`anucha143/boardgametaste`

but do NOT execute it yet.

## 16. Recommended Implementation Order

Break implementation into small reviewable phases.

Example:

```text
Phase 0 — isolated worktree/branch
Phase 1 — rename active technical slug
Phase 2 — Cloudflare/OpenNext scaffolding
Phase 3 — auth/proxy compatibility
Phase 4 — Cloudflare staging
Phase 5 — E2E + Free-plan measurements
Phase 6 — remediation
Phase 7 — production readiness
Phase 8 — optional repository rename
Phase 9 — eventual custom domain
```

## 17. Exact Commands Proposed

List commands that would be used during implementation.

Do not execute destructive commands.

## 18. Decision Gate

Finish with:

```text
READY TO IMPLEMENT
```

or

```text
NOT READY TO IMPLEMENT
```

and list unresolved blockers.

---

# IMPORTANT IMPLEMENTATION PRINCIPLE

This migration is **not** an opportunity for an unnecessary rewrite.

Prefer:

```text
Next.js + Supabase + existing domain logic
```

running on Cloudflare Workers/OpenNext.

Do not replace working architecture merely to make the stack more "Cloudflare-native."

The highest priorities are:

1. security
2. privacy
3. authentication correctness
4. MFA correctness
5. zero production-data loss
6. clean rollback
7. behavioral parity
8. Free-plan feasibility
9. performance
10. infrastructure simplification

After any future source-code modifications, remember to run:

```bash
graphify update .
```

as required by the repository instructions.