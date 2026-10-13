# Supabase development

The SQL migrations in this directory are the schema, constraints, functions,
grants, and Row Level Security source of truth. The application intentionally
does not add an ORM migration layer on top.

## Local workflow

1. Install Docker Desktop and start it.
2. Run `npm run supabase:start`.
3. Create a migration with `npm run db:new -- describe_the_change`.
4. Apply pending local migrations with `npm run db:apply:local` (preserves data).
5. Run `npm run db:check` for database lint, SQL/RLS tests and type generation.

Use `npm run supabase:reset` only when intentionally rebuilding the local database; it erases local data. Never add `--linked` to a reset.

## Named remote targets

`environments.json` records public project references. The selected working target is `production` / BoardgameTaste. Preview is a separate, currently inactive project. Credentials remain in the existing Supabase CLI login (`npx supabase login`) and, if required, `SUPABASE_DB_PASSWORD`; do not put tokens in this repository or chat.

| Command                                  | Result                                                                                                                                                   |
| ---------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `npm run db:doctor`                      | Check accessible project states, the legacy workspace link and Docker availability; no secret values printed.                                            |
| `npm run db:remote -- status production` | Compare local and remote migration history.                                                                                                              |
| `npm run db:remote -- plan production`   | Dry-run pending migrations; no schema changes.                                                                                                           |
| `npm run db:remote -- types production`  | Save hosted types to ignored `.artifacts/supabase/production.types.ts` for comparison; keep application types unchanged.                                 |
| `npm run db:remote -- apply production`  | Dry-run, then apply pending migrations to the explicitly selected project. Use for a reviewed, authorized migration.                                     |
| `npm run cf:free:build:production`       | Build the Cloudflare artifact using the selected project's hosted URL/public key and the recorded site URL. Does not deploy or alter local dotenv files. |

Remote migration commands copy the current SQL files into a fresh ignored `.artifacts/supabase/production-*` workdir, link it to the requested project and verify the link before operating. They never reuse the workspace's old Preview link. Captured API-key output is never logged; browser build selection rejects service-role and secret keys.

The workflow uses the project-pinned CLI via Node on Windows/Linux/macOS, so paths with spaces or Thai characters do not need shell escaping. There is no additional MCP plugin required. A future assistant can inspect the schema, prepare migrations and apply authorized changes using the same commands.

Verification on 2026-09-08: production is ACTIVE_HEALTHY and migration dry-run reports up to date. Preview is INACTIVE; Docker Desktop is not running, so local database tests were not executed. No production schema or data was changed by this setup.

References: [Supabase migration workflow](https://supabase.com/docs/guides/local-development/cli-workflows), [environment management](https://supabase.com/docs/guides/deployment/managing-environments).

The first migration is forward-only because it creates the initial empty
schema. For a local rollback, use `supabase db reset`. For a deployed database,
add a new compensating migration; never edit an already-applied migration.

## Security invariants

- Client roles cannot read raw profile, catalog cache, jobs, roles, reports, or
  audit tables.
- Public profiles are returned only by `get_public_profile`, a strict field
  allowlist.
- Personal notes, results, participants, ratings, contact links, and job errors
  are absent from that projection.
- The service-role key is server-only and is required for catalog ingestion,
  cron work, moderation writes, and operational jobs.
- Test owner, other-user, anonymous, and moderator access before every release.

Production builds use `phase3PresentationEnabled` from `environments.json`, verified against the live landing page on 2026-09-08. This avoids silently rolling back the live presentation when local dotenv flags differ.
