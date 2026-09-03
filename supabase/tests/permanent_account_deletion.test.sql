begin;
create extension if not exists pgtap with schema extensions;
select extensions.no_plan();
insert into auth.users (id,email,aud,role,raw_app_meta_data,raw_user_meta_data,created_at,updated_at,email_confirmed_at)
values ('91111111-1111-4111-8111-111111111111','permanent@example.test','authenticated','authenticated','{"provider":"email"}',
  '{"display_name":"Purge test","terms_version":"2026-07-30","privacy_version":"2026-07-30"}',now(),now(),now());
update public.profiles set account_status='active',profile_visibility='public'
where user_id='91111111-1111-4111-8111-111111111111';
select extensions.ok(not has_function_privilege('anon','public.request_permanent_account_deletion(text)','EXECUTE'),'anonymous cannot request deletion');
select extensions.ok(not has_table_privilege('authenticated','public.account_storage_cleanup_jobs','SELECT'),'cleanup tombstones are service only');
set local role authenticated;
select set_config('request.jwt.claims','{"sub":"91111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal1"}',true);
select extensions.throws_ok($$select public.request_permanent_account_deletion('delete')$$,'22023','permanent deletion confirmation required','wrong confirmation is rejected');
select extensions.is(public.get_own_account_status()->>'accountStatus','active','wrong confirmation does not hide the account');
select public.request_account_deletion();
select extensions.is(public.get_own_account_status()#>>'{deletion,mode}','scheduled','old clients keep scheduled semantics');
select extensions.is(public.get_own_account_status()#>>'{deletion,canRestore}','true','legacy recovery is preserved');
select public.cancel_account_deletion();
select public.request_permanent_account_deletion('DELETE');
select extensions.is(public.get_own_account_status()#>>'{deletion,mode}','permanent','new intent is permanent');
select set_config('test.permanent_request_id', public.get_own_account_status()#>>'{deletion,requestId}', true);
select extensions.lives_ok($$select public.retry_permanent_account_deletion(current_setting('test.permanent_request_id')::uuid)$$,'same account can retry existing intent');
select set_config('request.jwt.claims','{"sub":"92222222-2222-4222-8222-222222222222","role":"authenticated","aal":"aal1"}',true);
select extensions.throws_ok($$select public.retry_permanent_account_deletion(current_setting('test.permanent_request_id')::uuid)$$,'42501','eligible deletion request required','another session cannot turn retry into deletion of a different account');
select set_config('request.jwt.claims','{"sub":"91111111-1111-4111-8111-111111111111","role":"authenticated","aal":"aal1"}',true);
select extensions.is(public.get_own_account_status()#>>'{deletion,canRestore}','false','permanent intent is never recoverable');
select extensions.throws_ok($$select public.cancel_account_deletion()$$,'55000','account deletion can no longer be cancelled','permanent deletion cannot be restored');
select public.request_permanent_account_deletion('DELETE');
reset role;
select extensions.is((select count(*) from public.account_deletion_requests where user_id='91111111-1111-4111-8111-111111111111' and status='requested'),1::bigint,'duplicate confirmation uses the same pending request');
select extensions.ok((select purge_after <= now() from public.account_deletion_requests where user_id='91111111-1111-4111-8111-111111111111' and status='requested'),'permanent deletion is immediately due');
select extensions.is((select profile_visibility from public.profiles where user_id='91111111-1111-4111-8111-111111111111'),'private','permanent intent hides profile');
delete from auth.users where id='91111111-1111-4111-8111-111111111111';
select extensions.is((select count(*) from public.profiles where user_id='91111111-1111-4111-8111-111111111111'),0::bigint,'profile cascades with Auth');
select extensions.is((select count(*) from public.account_storage_cleanup_jobs where user_id='91111111-1111-4111-8111-111111111111'),1::bigint,'cleanup survives Auth/profile deletion');
select * from extensions.finish();
rollback;
