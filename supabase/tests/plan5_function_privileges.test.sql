begin;

create extension if not exists pgtap with schema extensions;

select extensions.plan(21);

create temporary table plan5_service_role_functions (
  function_signature regprocedure primary key
) on commit drop;

insert into plan5_service_role_functions (function_signature)
values
  ('public.activate_bgg_catalog_snapshot(uuid,numeric)'::regprocedure),
  ('public.restore_bgg_catalog_snapshot(uuid)'::regprocedure),
  ('public.discover_bgg_catalog(uuid,text,text,integer,integer,integer,integer,numeric,text,integer,numeric,integer,integer,numeric,numeric,text,text,text,boolean)'::regprocedure),
  ('public.enqueue_bgg_detail_hydration(bigint[],smallint,text)'::regprocedure),
  ('public.claim_bgg_detail_hydration_jobs(text,integer)'::regprocedure),
  ('public.claim_bgg_legacy_sync_jobs(text,integer)'::regprocedure),
  ('public.get_bgg_catalog_rollout_metrics()'::regprocedure);

select extensions.ok(
  not has_function_privilege('anon', function_signature, 'execute'),
  function_signature::text || ' is not executable by anon'
)
from plan5_service_role_functions
order by function_signature::text;

select extensions.ok(
  not has_function_privilege('authenticated', function_signature, 'execute'),
  function_signature::text || ' is not executable by authenticated'
)
from plan5_service_role_functions
order by function_signature::text;

select extensions.ok(
  has_function_privilege('service_role', function_signature, 'execute'),
  function_signature::text || ' remains executable by service_role'
)
from plan5_service_role_functions
order by function_signature::text;

select * from extensions.finish();
rollback;
