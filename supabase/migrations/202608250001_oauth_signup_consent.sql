begin;

-- OAuth redirects cannot carry user metadata through Supabase Auth's
-- signInWithOAuth API. Provision supported OAuth identities in a private,
-- unusable state and activate them only after the application verifies its
-- short-lived, server-signed consent ticket in the callback.
alter table public.profiles
  drop constraint if exists profiles_account_status_check;

alter table public.profiles
  add constraint profiles_account_status_check
  check (account_status in ('active', 'pending_consent', 'deleting', 'suspended'));

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  generated_username text;
  consent_time timestamptz := timezone('utc', now());
  identity_provider text := lower(coalesce(new.raw_app_meta_data ->> 'provider', ''));
  has_versioned_consent boolean :=
    coalesce(new.raw_user_meta_data ->> 'terms_version', '')
      in ('2026-07-15', '2026-07-30')
    and coalesce(new.raw_user_meta_data ->> 'privacy_version', '')
      in ('2026-07-15', '2026-07-30');
  is_supported_oauth boolean;
begin
  is_supported_oauth := identity_provider in ('google', 'facebook', 'twitter', 'x');
  if not has_versioned_consent and not is_supported_oauth then
    raise exception using
      errcode = '23514',
      message = 'versioned legal consent is required';
  end if;

  generated_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 12);

  insert into public.profiles (
    user_id, username, display_name, contact_links, profile_visibility,
    account_status
  ) values (
    new.id,
    generated_username,
    coalesce(
      nullif(left(new.raw_user_meta_data ->> 'display_name', 80), ''),
      nullif(left(new.raw_user_meta_data ->> 'full_name', 80), ''),
      nullif(left(new.raw_user_meta_data ->> 'name', 80), ''),
      'Player'
    ),
    '{"links":[]}'::jsonb,
    'private',
    case when is_supported_oauth then 'pending_consent' else 'active' end
  );

  insert into public.profile_privacy_settings (user_id) values (new.id);
  insert into public.user_preferences (user_id) values (new.id);
  insert into public.account_state_versions (user_id) values (new.id);

  if not is_supported_oauth then
    insert into public.account_consents (
      user_id,
      terms_version,
      terms_accepted_at,
      privacy_version,
      privacy_acknowledged_at
    ) values (
      new.id,
      new.raw_user_meta_data ->> 'terms_version',
      consent_time,
      new.raw_user_meta_data ->> 'privacy_version',
      consent_time
    );
  end if;
  return new;
end;
$$;

revoke all on function public.handle_new_user()
from public, anon, authenticated, service_role;

create or replace function public.activate_oauth_signup(
  p_user_id uuid,
  p_terms_version text,
  p_privacy_version text
)
returns boolean
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_status text;
  v_provider text;
  v_now timestamptz := timezone('utc', now());
begin
  if p_user_id is null then
    raise exception using errcode = '22004', message = 'user id is required';
  end if;
  if p_terms_version <> '2026-07-30'
    or p_privacy_version <> '2026-07-30' then
    raise exception using errcode = '23514', message = 'current legal consent is required';
  end if;

  select profile.account_status
  into v_status
  from public.profiles as profile
  where profile.user_id = p_user_id
  for update;

  if v_status = 'active' then
    return exists (
      select 1 from public.account_consents as consent
      where consent.user_id = p_user_id
        and consent.terms_version = p_terms_version
        and consent.privacy_version = p_privacy_version
    );
  end if;
  if v_status is distinct from 'pending_consent' then
    raise exception using errcode = '42501', message = 'OAuth signup is not pending';
  end if;

  select lower(coalesce(identity.raw_app_meta_data ->> 'provider', ''))
  into v_provider
  from auth.users as identity
  where identity.id = p_user_id;
  if coalesce(v_provider, '') not in ('google', 'facebook', 'twitter', 'x') then
    raise exception using errcode = '42501', message = 'OAuth identity is required';
  end if;

  insert into public.account_consents (
    user_id,
    terms_version,
    terms_accepted_at,
    privacy_version,
    privacy_acknowledged_at
  ) values (
    p_user_id,
    p_terms_version,
    v_now,
    p_privacy_version,
    v_now
  );

  update public.profiles
  set account_status = 'active'
  where user_id = p_user_id and account_status = 'pending_consent';

  return true;
end;
$$;

revoke all on function public.activate_oauth_signup(uuid, text, text)
from public, anon, authenticated, service_role;
grant execute on function public.activate_oauth_signup(uuid, text, text)
to service_role;

commit;
