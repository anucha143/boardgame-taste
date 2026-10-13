# UI fix release — 10 September 2026

Implemented the four items in UI_FIX_PLAN_2026-09-10.md and deployed to production.

## Changes

- List and Grid GameCard each render one BGG rating; unknown ratings remain absent. Compact discovery table retains its existing single average-rating column and unknown marker.
- Shared decorative SVG game shelf replaces the avatar-like panda in profile, library and history empty states. Empty profile uses a compact side-by-side layout on wider screens.
- BGG attribution and owner/visitor actions are in a separate responsive footer. Private owner previews retain owner tools.
- Choose pinned games links to `/en/library#pinned-games`. The independent manager searches saved games, handles missing metadata, shows a six-game limit, and confirms success only after the existing revision-checked save RPC resolves. Failed saves do not publish a pin. Account changes remount the manager to clear search and feedback.
- Public rendering separates existing authorized pinned and shared games without changing the privacy projection, database schema, RLS, or statuses.

## Verification

- TypeScript: passed all three project configurations.
- ESLint: passed for all changed source and test files.
- Focused regression suites: 36/36 passed across nine files (ratings, profile sections/ownership, manager, store saves and limits, missing metadata, library controls and privacy).
- Final production artifact packaged browser suite: 12/12 passed, desktop and 320px mobile.
- Local fixture browser: non-Favourite pin survives reload; empty-library destination works; screenshots at 320, 768 and 1440px for saved games and populated/empty profiles, with no horizontal overflow in the checked populated pages. Hidden profile fields also inspected.
- Preview browser: deployed member JS/CSS renders visitor Pinned/Shared sections and footer at 320, 768 and 1440px without horizontal overflow, using intercepted fixture profile data and an auto-route shell. These screenshots validate the deployed UI, not a live user's backend data.
- `graphify update .` completed after source changes.
- Worker gzip: 18,893 / 32,768 bytes. Static assets: 4,912,162 / 5,242,880 bytes.

## Release identity

- Production: https://boardgametaste-free.anucha143.workers.dev
- Version: `480948af-cc39-46c7-a86d-fcba600c42e2`, 100% traffic.
- Preview: https://480948af-boardgametaste-free.anucha143.workers.dev
- Previous version: `7a06acc7-5ea1-452a-b788-3ec54e325cfb`.
- Artifact SHA-256: `41ff65ef27a2e540dc920c0aa0249ae443dfbaa152eccebf14842f01d208676a`.
- Member bundle: `/_static-shell/client/member-DDEGI7AY.js`.
- Production `/build-info.json`, library HTML bundle reference, and served member bundle were verified against the tested artifact after deployment.
- Existing uncommitted workspace work was preserved; no commit/reset or database migration was performed.

Rollback if needed:

```powershell
npx wrangler versions deploy 7a06acc7-5ea1-452a-b788-3ec54e325cfb@100 --config wrangler.free-gateway.jsonc --yes
```

## Evidence and limits

Screenshots are in `output/ui-fix-*.png`: library/profile/empty at three widths, hidden fields, preview visitor at three widths, and production Discover before/after. The before image covers production Discover only; a full matching before set for all four original issues was not captured.

No real production account's game statuses were changed for testing. Remote save success/failure and the six-pin limit were tested with mocked RPC responses, while browser persistence was tested with isolated local fixture storage. A live authenticated Supabase pin round trip and cross-account backend integration were not exercised. Existing compiler deprecation warnings remain; they did not fail the checks.
