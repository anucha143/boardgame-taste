begin;

-- Consent is recorded as an immutable, versioned event created alongside the
-- Auth identity. Application UI alone is not considered enforcement.
create table public.account_consents (
  user_id uuid primary key references public.profiles(user_id) on delete cascade,
  age_over_18_confirmed_at timestamptz not null,
  terms_version text not null check (char_length(terms_version) between 1 and 40),
  terms_accepted_at timestamptz not null,
  privacy_version text not null check (char_length(privacy_version) between 1 and 40),
  privacy_acknowledged_at timestamptz not null,
  created_at timestamptz not null default timezone('utc', now())
);

alter table public.account_consents enable row level security;

create policy "owner reads own consent"
on public.account_consents for select to authenticated
using (user_id = auth.uid());

grant select on public.account_consents to authenticated;
grant all privileges on public.account_consents to service_role;

create or replace function public.is_safe_contact_links(p_contact_links jsonb)
returns boolean
language plpgsql
immutable
set search_path = ''
as $$
declare
  item jsonb;
  label_value text;
  url_value text;
begin
  if p_contact_links is null or jsonb_typeof(p_contact_links) <> 'object' then
    return false;
  end if;
  if exists (
    select 1
    from jsonb_object_keys(p_contact_links) as contact_key
    where contact_key <> 'links'
  ) then
    return false;
  end if;
  if jsonb_typeof(coalesce(p_contact_links -> 'links', '[]'::jsonb)) <> 'array'
    or jsonb_array_length(coalesce(p_contact_links -> 'links', '[]'::jsonb)) > 5 then
    return false;
  end if;

  for item in
    select value
    from jsonb_array_elements(coalesce(p_contact_links -> 'links', '[]'::jsonb))
  loop
    if jsonb_typeof(item) <> 'object'
      or not (item ?& array['label', 'url'])
      or exists (
        select 1 from jsonb_object_keys(item) as item_key
        where item_key not in ('label', 'url')
      ) then
      return false;
    end if;
    label_value := item ->> 'label';
    url_value := item ->> 'url';
    if label_value is null
      or char_length(label_value) not between 1 and 40
      or label_value <> btrim(label_value)
      or url_value is null
      or char_length(url_value) not between 1 and 500
      or url_value <> btrim(url_value)
      or url_value !~* '^https?://[^[:space:]]+$' then
      return false;
    end if;
  end loop;
  return true;
end;
$$;

-- The field had no product writer before this migration. Discard malformed
-- legacy placeholders rather than ever making them public by accident.
update public.profiles
set contact_links = '{"links":[]}'::jsonb
where not public.is_safe_contact_links(contact_links);

alter table public.profiles
add constraint profiles_contact_links_safe
check (public.is_safe_contact_links(contact_links));

revoke all on function public.is_safe_contact_links(jsonb) from public;
grant execute on function public.is_safe_contact_links(jsonb) to authenticated, service_role;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  generated_username text;
  consent_time timestamptz := timezone('utc', now());
begin
  if coalesce(new.raw_user_meta_data ->> 'age_confirmed', 'false') <> 'true'
    or new.raw_user_meta_data ->> 'terms_version' <> '2026-07-15'
    or new.raw_user_meta_data ->> 'privacy_version' <> '2026-07-15' then
    raise exception using
      errcode = '23514',
      message = 'versioned age and legal consent is required';
  end if;

  generated_username := 'player_' || substr(replace(new.id::text, '-', ''), 1, 12);

  insert into public.profiles (user_id, username, display_name, contact_links)
  values (
    new.id,
    generated_username,
    coalesce(nullif(left(new.raw_user_meta_data ->> 'display_name', 80), ''), 'Player'),
    '{"links":[]}'::jsonb
  );

  insert into public.profile_privacy_settings (user_id) values (new.id);
  insert into public.user_preferences (user_id) values (new.id);
  insert into public.account_state_versions (user_id) values (new.id);
  insert into public.account_consents (
    user_id,
    age_over_18_confirmed_at,
    terms_version,
    terms_accepted_at,
    privacy_version,
    privacy_acknowledged_at
  ) values (
    new.id,
    consent_time,
    new.raw_user_meta_data ->> 'terms_version',
    consent_time,
    new.raw_user_meta_data ->> 'privacy_version',
    consent_time
  );
  return new;
end;
$$;

-- Wrap the existing atomic writer so contact state participates in the same
-- transaction and optimistic revision as every other account-owned table.
create or replace function public.save_account_state_v2(
  p_expected_revision bigint,
  p_state jsonb,
  p_locale text default null,
  p_complete_onboarding boolean default false
)
returns bigint
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user_id uuid := auth.uid();
  v_next_revision bigint;
  v_contact_links jsonb;
begin
  if jsonb_typeof(p_state #> '{profile,contactLinks}') <> 'array'
    or jsonb_typeof(p_state #> '{profile,showContactLinks}') <> 'boolean' then
    raise exception using errcode = '22023', message = 'invalid contact settings';
  end if;

  v_contact_links := jsonb_build_object(
    'links',
    p_state #> '{profile,contactLinks}'
  );
  if not public.is_safe_contact_links(v_contact_links) then
    raise exception using errcode = '22023', message = 'unsafe contact links';
  end if;

  v_next_revision := public.save_account_state(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then
    return null;
  end if;

  update public.profiles
  set contact_links = v_contact_links
  where user_id = v_user_id;

  update public.profile_privacy_settings
  set contact_visibility = case
    when (p_state #>> '{profile,showContactLinks}')::boolean then 'public'
    else 'private'
  end
  where user_id = v_user_id;

  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state(bigint, jsonb, text, boolean) from authenticated;
revoke all on function public.save_account_state_v2(bigint, jsonb, text, boolean) from public;
grant execute on function public.save_account_state_v2(bigint, jsonb, text, boolean) to authenticated;

-- Extend the existing strict public projection only after it has already
-- passed profile visibility and block checks.
create or replace function public.get_public_profile_v2(p_username extensions.citext)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  result jsonb;
  profile_user_id uuid;
  contact_links jsonb;
  contact_visibility text;
  viewer_is_member boolean;
begin
  result := public.get_public_profile(p_username);
  if result is null then
    return null;
  end if;

  select p.user_id, p.contact_links, privacy.contact_visibility
  into profile_user_id, contact_links, contact_visibility
  from public.profiles p
  join public.profile_privacy_settings privacy on privacy.user_id = p.user_id
  where p.username = p_username and p.account_status = 'active';

  viewer_is_member := auth.uid() is not null and public.is_active_user();
  if auth.uid() = profile_user_id
    or contact_visibility = 'public'
    or (contact_visibility = 'members' and viewer_is_member) then
    return result || jsonb_build_object(
      'contactLinks',
      coalesce(contact_links -> 'links', '[]'::jsonb)
    );
  end if;

  return result || jsonb_build_object('contactLinks', '[]'::jsonb);
end;
$$;

revoke all on function public.get_public_profile_v2(extensions.citext) from public;
grant execute on function public.get_public_profile_v2(extensions.citext) to anon, authenticated;

comment on table public.account_consents is
  'Immutable proof of age confirmation and the legal document versions accepted when an identity was created.';
comment on function public.save_account_state_v2(bigint, jsonb, text, boolean) is
  'Atomically persists validated account state including external contact-link privacy.';
comment on function public.get_public_profile_v2(extensions.citext) is
  'Strict public allowlist. Contact links appear only after explicit per-field visibility opt-in.';

commit;
