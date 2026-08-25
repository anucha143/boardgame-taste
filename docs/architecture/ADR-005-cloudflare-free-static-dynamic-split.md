# ADR-005: Cloudflare Free static-assets-first split

- Status: Accepted for isolated staging and phased decomposition
- Date: 2026-08-21

## Context

The full Next.js/OpenNext Worker deployed successfully, but hosted telemetry recorded repeat `exceededCpu` failures at the Workers Free 10 ms HTTP CPU limit. Ordinary landing, authentication and protected-shell SSR consumed 36–59 ms; social image generation reached 1,251 ms. Optimizing only image routes cannot make the monolithic Next runtime reliable on Free.

The existing application already separates most protected page rendering from client-side account state. Supabase Auth and PostgreSQL RLS remain the authoritative data boundaries. Five public content routes are already prerendered by Next.

## Decision

Build a second, isolated deployment topology:

1. Cloudflare Static Assets serves an allowlisted zero-hydration HTML shell for landing/legal content. Its CSS/fonts use a dedicated `/_static-shell/*` namespace so matching asset requests do not invoke a Worker; `/_next/*` remains a dynamic compatibility-backend namespace.
2. Interactive public routes may add a content-hashed standalone client bundle in the static namespace. The bundle must not depend on Next's router, Flight protocol, image optimizer or server runtime, and the static document must contain no account state.
3. A small gateway Worker runs only for an explicit dynamic-route allowlist. It fails closed when no dedicated staging backend is configured and never defaults to production. Mutation Origin and Fetch Metadata are checked at the public boundary before Origin is rewritten for the backend's existing CSRF guard. Accepted browser metadata is removed from the server-to-server hop. When the compatibility backend is a protected Vercel preview, the gateway replaces caller-supplied bypass headers with a Cloudflare secret binding.
4. The first spike may proxy dynamic requests to a dedicated compatibility backend so static CPU can be measured independently. This is a transition boundary, not the final architecture.
5. Dynamic functions are then migrated route-by-route to browser Supabase/RLS, thin Workers, pre-generated artifacts or an explicitly selected background runtime. Every migrated group must pass the 10 ms hosted CPU gate.
6. Private/unlisted data, signed avatar URLs, authenticated HTML and MFA state are never pre-generated into public assets.

## Consequences

- Public static requests become unlimited/free Cloudflare asset requests and avoid the OpenNext bootstrap.
- The gateway preserves a same-origin browser surface while backend decomposition proceeds.
- Static page navigation in the first spike uses ordinary document navigation; Next hydration/Flight payloads are removed intentionally.
- Phase 5 applies the same boundary to `/en/discover`: Static Assets serve its document and standalone client bundle, while catalog/account APIs remain dynamic and fail closed.
- Dynamic behavior still depends on the compatibility backend until its route group is replaced.
- A client-side auth gate may improve navigation UX but never replaces API authentication, fresh MFA assurance or RLS.
- Production Vercel, the existing Cloudflare Worker, DNS and Cron remain unchanged during the spike.
- Hosted staging telemetry on 2026-08-21 confirmed that 40 static page/CSS requests produced no Worker invocation, while 80 representative gateway requests completed with `ok` outcomes, 0 ms CPU p95 per route group and a 3 ms overall maximum. This accepts the topology for continued decomposition, not for production cutover.

## Rejected for this phase

- Raising CPU limits: unavailable on Workers Free.
- Pre-generating every BGG game/profile: unbounded build size and privacy/invalidation risk.
- Rewriting the entire UI in another framework before measuring the static-assets-first split.
- Pointing an experimental gateway at the production backend by default.
