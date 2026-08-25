begin;

-- Browser-direct member shells embed these two catalog relations while
-- reading owner rows. Expose only the identifiers/labels required to rebuild
-- account state, and keep the lookup unavailable to anonymous or stale-AAL
-- sessions.
create policy games_active_member_lookup
on public.games
for select
to authenticated
using (
  (select public.is_active_user())
  and (select public.has_sufficient_aal())
);

create policy taxonomies_active_member_lookup
on public.taxonomies
for select
to authenticated
using (
  (select public.is_active_user())
  and (select public.has_sufficient_aal())
);

grant select (id, bgg_id) on public.games to authenticated;
grant select (id, name, taxonomy_type) on public.taxonomies to authenticated;

comment on policy games_active_member_lookup on public.games is
  'Allows fresh-AAL active members to resolve their own game foreign keys to BGG identifiers.';

comment on policy taxonomies_active_member_lookup on public.taxonomies is
  'Allows fresh-AAL active members to resolve their own taxonomy preferences to labels.';

commit;
