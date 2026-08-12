-- Supabase grants EXECUTE to API roles through default function privileges.
-- Plan 5 catalog RPCs run only through trusted server-side service-role clients,
-- so remove the default API grants explicitly after every function exists.

revoke all on function public.activate_bgg_catalog_snapshot(uuid, numeric)
  from public, anon, authenticated, service_role;
grant execute on function public.activate_bgg_catalog_snapshot(uuid, numeric)
  to service_role;

revoke all on function public.restore_bgg_catalog_snapshot(uuid)
  from public, anon, authenticated, service_role;
grant execute on function public.restore_bgg_catalog_snapshot(uuid)
  to service_role;

revoke all on function public.discover_bgg_catalog(
  uuid, text, text, integer, integer, integer, integer, numeric, text,
  integer, numeric, integer, integer, numeric, numeric, text, text, text,
  boolean
)
  from public, anon, authenticated, service_role;
grant execute on function public.discover_bgg_catalog(
  uuid, text, text, integer, integer, integer, integer, numeric, text,
  integer, numeric, integer, integer, numeric, numeric, text, text, text,
  boolean
)
  to service_role;

revoke all on function public.enqueue_bgg_detail_hydration(bigint[], smallint, text)
  from public, anon, authenticated, service_role;
grant execute on function public.enqueue_bgg_detail_hydration(bigint[], smallint, text)
  to service_role;

revoke all on function public.claim_bgg_detail_hydration_jobs(text, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.claim_bgg_detail_hydration_jobs(text, integer)
  to service_role;

revoke all on function public.claim_bgg_legacy_sync_jobs(text, integer)
  from public, anon, authenticated, service_role;
grant execute on function public.claim_bgg_legacy_sync_jobs(text, integer)
  to service_role;

revoke all on function public.get_bgg_catalog_rollout_metrics()
  from public, anon, authenticated, service_role;
grant execute on function public.get_bgg_catalog_rollout_metrics()
  to service_role;
