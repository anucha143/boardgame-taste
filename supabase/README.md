# Supabase development

The SQL migrations in this directory are the schema, constraints, functions,
grants, and Row Level Security source of truth. The application intentionally
does not add an ORM migration layer on top.

## Local workflow

1. Install Docker Desktop and start it.
2. Run `npm run supabase:start`.
3. Run `npm run supabase:reset` after migration changes.
4. Generate application types with `npm run db:types`.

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
