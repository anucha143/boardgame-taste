begin;

create policy account_state_versions_owner_select
on public.account_state_versions
for select
to authenticated
using (
  (select auth.uid()) = user_id
  and (select public.is_active_user())
  and (select public.has_sufficient_aal())
);

grant select on public.account_state_versions to authenticated;

comment on policy account_state_versions_owner_select
on public.account_state_versions is
  'Browser-direct account shells may read only their own revision after active-account and fresh-AAL checks.';

commit;
