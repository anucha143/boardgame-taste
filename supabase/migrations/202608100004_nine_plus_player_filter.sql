-- Treat the highest player-count selector as a 9+ bucket. Patch the existing
-- discovery function in place so databases that already applied Phase 2 gain
-- the new behavior without duplicating the large function definition here.

begin;

do $migration$
declare
  function_signature constant text :=
    'public.discover_bgg_catalog(uuid,text,text,integer,integer,integer,integer,numeric,text,integer,numeric,integer,integer,numeric,numeric,text,text,text,boolean)';
  old_filter constant text :=
    'g.min_players <= p_players and g.max_players >= p_players';
  new_filter constant text :=
    '(p_players = 9 and g.max_players >= 9)
                or (p_players <> 9
                  and g.min_players <= p_players and g.max_players >= p_players)';
  function_definition text;
  patched_definition text;
  old_occurrences integer;
begin
  select pg_get_functiondef(to_regprocedure(function_signature))
  into function_definition;

  if function_definition is null then
    raise exception 'discover_bgg_catalog was not found';
  end if;

  old_occurrences := (
    length(function_definition) -
    length(replace(function_definition, old_filter, ''))
  ) / length(old_filter);

  if old_occurrences = 0 and position(
    '(p_players = 9 and g.max_players >= 9)' in function_definition
  ) > 0 then
    return;
  end if;

  if old_occurrences <> 2 then
    raise exception
      'expected two player-range filters in discover_bgg_catalog, found %',
      old_occurrences;
  end if;

  patched_definition := replace(
    function_definition,
    old_filter,
    new_filter
  );
  execute patched_definition;
end;
$migration$;

comment on function public.discover_bgg_catalog(
  uuid, text, text, integer, integer, integer, integer, numeric, text,
  integer, numeric, integer, integer, numeric, numeric, text, text, text,
  boolean
) is
  'Server-only bounded cursor query over an immutable BGG catalog snapshot; player count 9 represents the 9+ bucket.';

commit;
