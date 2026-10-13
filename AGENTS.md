## graphify

This project has a knowledge graph at graphify-out/ with god nodes, community structure, and cross-file relationships.

When the user types `/graphify`, use the installed graphify skill or instructions before doing anything else.

Rules:

- For codebase questions, first run `graphify query "<question>"` when graphify-out/graph.json exists. Use `graphify path "<A>" "<B>"` for relationships and `graphify explain "<concept>"` for focused concepts. These return a scoped subgraph, usually much smaller than GRAPH_REPORT.md or raw grep output.
- Dirty graphify-out/ files are expected after hooks or incremental updates; dirty graph files are not a reason to skip graphify. Only skip graphify if the task is about stale or incorrect graph output, or the user explicitly says not to use it.
- If graphify-out/wiki/index.md exists, use it for broad navigation instead of raw source browsing.
- Read graphify-out/GRAPH_REPORT.md only for broad architecture review or when query/path/explain do not surface enough context.
- After modifying code, run `graphify update .` to keep the graph current (AST-only, no API cost).

## Supabase workflow

- Read `supabase/README.md` before database work. Named project targets are recorded in `supabase/environments.json`; the user selected `production` (BoardgameTaste) on 2026-09-08.
- Start with `npm run db:doctor`. The main workspace CLI link may still point to the inactive Preview project; never infer the intended remote target from that link.
- Use `npm run db:remote -- plan production` to inspect pending migrations without applying them. Remote commands create isolated workdirs and verify the target reference, leaving the main workspace link unchanged.
- Make schema/RLS/RPC changes as new SQL migrations; do not rewrite applied migrations. Run local DB checks when Docker is available. Use `npm run db:remote -- types production` for a read-only schema comparison; it does not overwrite application types.
- For an authorized remote migration, run `npm run db:remote -- apply production` after reviewing the plan and tests. Never use remote reset, include-seed, or migration repair as a routine fix.
- Keep credentials in the existing CLI login or environment/secret storage. Never print API-key command output or commit credentials. `npm run cf:free:build:production` fetches only a public key for its build environment, without modifying `.env.local` or deploying.
