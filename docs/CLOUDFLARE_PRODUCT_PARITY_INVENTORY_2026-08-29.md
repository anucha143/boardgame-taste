# Cloudflare product parity inventory

Status: Partial Phase 0–1 safety foundation; phase gates remain open

Prepared: 2026-08-29 (Asia/Bangkok)

Implementation branch: `codex/cloudflare-product-parity-phase-0-1`

## Provenance

| Role                              | Commit                                     | Relationship                                                               |
| --------------------------------- | ------------------------------------------ | -------------------------------------------------------------------------- |
| Current repository baseline       | `beb71d5393676bc5a65dbf114cc797640b74acd3` | Documentation-only commit on `master`                                      |
| Deployed Cloudflare code baseline | `98bb0c3a3c96913985f8c0e3e80373a75b75f12e` | Last code-bearing production merge before this restoration                 |
| Mature product/UX baseline        | `f1a08285535dd3f71c4aeb0de6307d3da47da6c4` | Visual and interaction reference; never merge or deploy as a complete tree |
| Shared ancestor                   | `09eac9f380cf09f46af6cd18537509b5f94148cb` | Point where the product branch and Cloudflare/master line diverged         |

`f1a0828` is not an ancestor of `98bb0c3`. The missing product behavior is a branch-provenance and porting gap, not an accidental selection of an older Worker version.

## Build identity contract

Every packaged Cloudflare static artifact must contain:

- `build-info.json` with the full source commit, working-tree state including untracked files (`clean` or `dirty`), the Cloudflare architecture baseline, the mature product baseline, parity status, and a deterministic SHA-256 of the packaged artifact and its canonical manifest metadata.
- The same provenance object in `static-shell-manifest.json`.
- `<meta name="boardgametaste-build">` in every packaged HTML document.
- `<meta name="boardgametaste-source-tree">` in every packaged HTML document.
- `<meta name="boardgametaste-product-baseline">` in every packaged HTML document.

The public marker contains Git identities only. It must never contain a branch credential, environment value, token, user identifier, or secret.

A `dirty` marker is diagnostic only. Dirty artifacts are non-releaseable, and CI rejects them; the marker does not claim that an uncommitted source delta is reproducible.

## Open Phase 0–1 gates

This document is an inventory and safety foundation, not proof that the restoration plan's Phase 0 or Phase 1 is complete. The following evidence remains required before those gates can close:

- Screenshot-to-commit provenance and an explicit Cloudflare Worker deployment/version record.
- A captured static baseline artifact hash and the production Supabase schema head.
- The complete Appendix A capability/status matrix, including feature flags and logging contracts.
- Packaged-browser and Cloudflare preview evidence for the required public, auth, member, privacy, and failure flows.
- Confirmation that the deployed artifact exposes a clean source identity and matches the reviewed PR commit.

## Packaged route matrix

| Route or pattern             | Document/client source                                            | Auth                 | Indexing intent                     | Current parity                                                                                                               |
| ---------------------------- | ----------------------------------------------------------------- | -------------------- | ----------------------------------- | ---------------------------------------------------------------------------------------------------------------------------- |
| `/`                          | Redirect to `/en`; fallback `en/app-shell.html` + `member` client | Mixed                | Redirect only                       | Retained redirect; fallback is implementation detail                                                                         |
| `/en`                        | `en.html`; no route client                                        | Public               | Index                               | **Partial:** current reduced landing still contains the Anya placeholder and lacks the mature carousel/shared session header |
| `/en/community-guidelines`   | Static Next document                                              | Public               | Index                               | Retained                                                                                                                     |
| `/en/data-sources`           | Static Next document                                              | Public               | Index                               | Partial shared-header parity                                                                                                 |
| `/en/discover`               | Static document + `discover` client                               | Public               | Index                               | Partial catalog, layout, and shared-session parity                                                                           |
| `/en/auth/sign-in`           | Static document + shared `auth` client                            | Public               | Noindex                             | Security behavior retained; presentation parity partial                                                                      |
| `/en/auth/sign-up`           | Static document + shared `auth` client                            | Public               | Noindex                             | Security behavior retained; presentation parity partial                                                                      |
| `/en/auth/callback`          | Callback shell + `authCallback` client                            | Public callback      | Noindex                             | Retained with fail-closed MFA handoff                                                                                        |
| `/en/auth/mfa`               | MFA shell + `authMfa` client                                      | Session              | Noindex                             | Retained with fail-closed assurance checks                                                                                   |
| `/en/home`                   | Static document + shared `member` client                          | Required             | Noindex                             | Partial member-shell parity                                                                                                  |
| `/en/library`                | Static document + shared `member` client                          | Required             | Noindex                             | Partial; owned/favorite semantic and presentation parity incomplete                                                          |
| `/en/plays`                  | Static document + shared `member` client                          | Required             | Noindex                             | Partial                                                                                                                      |
| `/en/plays/new`              | Static document + shared `member` client                          | Required             | Noindex                             | Partial                                                                                                                      |
| `/en/recommendations`        | Static document + shared `member` client                          | Required             | Noindex                             | Partial                                                                                                                      |
| `/en/profile`                | Static document + shared `member` client                          | Required             | Noindex                             | Partial profile/avatar/share parity                                                                                          |
| `/en/settings`               | Static document + shared `member` client                          | Required             | Noindex                             | Partial                                                                                                                      |
| `/en/onboarding`             | Static document + shared `member` client                          | Required             | Noindex                             | **Partial:** mature six-step progress, picker, and avatar experience is not restored                                         |
| `/en/moderation`             | Static document + shared `member` client                          | Operator             | Noindex                             | Retained thin-client capability                                                                                              |
| `/en/report`                 | Static document + shared `member` client                          | Mixed                | Noindex                             | Retained thin-client capability                                                                                              |
| `/en/privacy`                | Static Next document                                              | Public               | Index                               | Retained                                                                                                                     |
| `/en/terms`                  | Static Next document                                              | Public               | Index                               | Retained                                                                                                                     |
| `/en/games/:bggId`           | SPA fallback + automatic `game-detail` member route               | Public               | Target index; currently client-only | Partial; requires the Phase 10 rendering/SEO decision                                                                        |
| `/en/u/:username`            | SPA fallback + automatic `public-profile` member route            | Public/privacy-gated | Target index when public            | Partial; client-only shell and privacy gates retained                                                                        |
| `/en/plays/:playId/edit`     | SPA fallback + automatic `play-edit` member route                 | Required             | Noindex                             | Partial                                                                                                                      |
| `/en/u/:username/collection` | No current automatic route                                        | Public/privacy-gated | Target index when public            | **Missing**                                                                                                                  |
| `/game-sitemaps/*`           | No packaged static projection                                     | Public               | Sitemap                             | **Missing;** requires Phase 10 ADR                                                                                           |

## Historical capability inventory

| Capability                                  | Historical source                                           | Current state                  | Restoration phase |
| ------------------------------------------- | ----------------------------------------------------------- | ------------------------------ | ----------------- |
| Landing three-slide preview                 | `f1a0828:src/components/landing-preview-carousel.tsx`       | Missing from Cloudflare/master | 3                 |
| Account dropdown                            | `f1a0828:src/components/account-menu.tsx`                   | Missing from Cloudflare/master | 2                 |
| Guided onboarding progress                  | `f1a0828:src/modules/onboarding/progress.ts`                | Missing from Cloudflare/master | 5                 |
| Shareable owned collection page             | `f1a0828:src/app/[locale]/u/[username]/collection/page.tsx` | Missing route                  | 8                 |
| Avatar crop utilities                       | Mature pre-migration onboarding/profile code                | Missing or reduced             | 5 and 8           |
| Dynamic game sitemap children               | Pre-migration `src/app/game-sitemaps/` routes               | Missing from static production | 10                |
| Current thin API, privacy, and MFA controls | Current `master`                                            | Retained and authoritative     | Must not regress  |

## Phase 1 automated guardrails

The Cloudflare static build must fail when any of these conditions is true:

1. The required packaged route contract shrinks, duplicates a route, or changes without an explicit contract update.
2. A packaged HTML, JavaScript, CSS, JSON, XML, source map, SVG, text, or web manifest references `/_next/image`, a `vercel.app`/`vercel.com` host, an `x-vercel-*` header, or the Vercel automation bypass secret name.
3. A packaged document lacks the build and product-baseline meta markers.
4. `build-info.json` and `static-shell-manifest.json` disagree.
5. The deterministic artifact SHA-256 does not match the packaged files and canonical manifest metadata.
6. The gateway contains a Vercel compatibility backend.
7. A client bundle exposes server-only secret names or depends on the removed Next runtime.
8. A configured server-only value appears in a packaged file, or a server-only Supabase key is supplied as a public key.

## Evidence commands

```powershell
git merge-base f1a0828 98bb0c3
git merge-base --is-ancestor f1a0828 98bb0c3
npm run test:cloudflare-static
npm run cf:free:dry-run
Get-Content .cloudflare-static-shell/build-info.json
Get-Content .cloudflare-static-shell/static-shell-manifest.json
```

Do not paste the contents of environment files or provider secret stores into evidence.

## Next bounded implementation

After this inventory and its guardrails pass review, Phase 2 should port the shared shell, authoritative session hydration, and account menu from the historical behavior into the current Cloudflare static/member client architecture. It must not copy the complete `f1a0828` tree, restore Vercel as an upstream, or change production during the implementation PR.
