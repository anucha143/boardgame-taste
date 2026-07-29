-- The Data API function exposure controls can add explicit EXECUTE grants to
-- anon/authenticated. Reassert the least-privilege contract after every
-- function used by the application has been created.

revoke all on function public.claim_account_state_revision(uuid, bigint)
from public, anon, authenticated, service_role;
grant execute on function public.claim_account_state_revision(uuid, bigint)
to service_role;

revoke all on function public.claim_bgg_sync_jobs(text, integer)
from public, anon, authenticated, service_role;
grant execute on function public.claim_bgg_sync_jobs(text, integer)
to service_role;

revoke all on function public.claim_due_account_deletions(text, integer)
from public, anon, authenticated, service_role;
grant execute on function public.claim_due_account_deletions(text, integer)
to service_role;

revoke all on function public.consume_api_rate_limit(
  text,
  text,
  timestamptz,
  timestamptz,
  integer
)
from public, anon, authenticated, service_role;
grant execute on function public.consume_api_rate_limit(
  text,
  text,
  timestamptz,
  timestamptz,
  integer
)
to service_role;

-- Trigger-only functions do not need to be callable through PostgREST.
revoke all on function public.enforce_profile_pin_consistency()
from public, anon, authenticated, service_role;
revoke all on function public.handle_new_user()
from public, anon, authenticated, service_role;
revoke all on function public.reject_reserved_username()
from public, anon, authenticated, service_role;
revoke all on function public.set_updated_at()
from public, anon, authenticated, service_role;

-- Retired RPC versions remain in the schema only for migration compatibility.
revoke all on function public.get_public_profile(extensions.citext)
from public, anon, authenticated, service_role;
revoke all on function public.get_public_profile_v2(extensions.citext)
from public, anon, authenticated, service_role;
revoke all on function public.resolve_profile_report(uuid, text, text)
from public, anon, authenticated, service_role;
revoke all on function public.save_account_state(bigint, jsonb, text, boolean)
from public, anon, authenticated, service_role;
revoke all on function public.save_account_state_v2(bigint, jsonb, text, boolean)
from public, anon, authenticated, service_role;
revoke all on function public.save_account_state_v3(bigint, jsonb, text, boolean)
from public, anon, authenticated, service_role;
revoke all on function public.save_account_state_v4(bigint, jsonb, text, boolean)
from public, anon, authenticated, service_role;

-- Public profile lookup intentionally serves both visitors and members.
revoke all on function public.get_public_profile_v3(extensions.citext)
from public, anon, authenticated, service_role;
grant execute on function public.get_public_profile_v3(extensions.citext)
to anon, authenticated;

-- RLS/check helpers and current member RPCs still enforce auth.uid() and role
-- checks internally, but anonymous visitors must not invoke them.
revoke all on function public.is_active_user()
from public, anon, authenticated, service_role;
grant execute on function public.is_active_user()
to authenticated;

revoke all on function public.is_moderator()
from public, anon, authenticated, service_role;
grant execute on function public.is_moderator()
to authenticated;

revoke all on function public.is_safe_contact_links(jsonb)
from public, anon, authenticated, service_role;
grant execute on function public.is_safe_contact_links(jsonb)
to authenticated, service_role;

revoke all on function public.moderate_profile_report(uuid, text, text, text)
from public, anon, authenticated, service_role;
grant execute on function public.moderate_profile_report(uuid, text, text, text)
to authenticated;

revoke all on function public.request_account_deletion()
from public, anon, authenticated, service_role;
grant execute on function public.request_account_deletion()
to authenticated;

revoke all on function public.save_account_state_v5(
  bigint,
  jsonb,
  text,
  boolean
)
from public, anon, authenticated, service_role;
grant execute on function public.save_account_state_v5(
  bigint,
  jsonb,
  text,
  boolean
)
to authenticated;
