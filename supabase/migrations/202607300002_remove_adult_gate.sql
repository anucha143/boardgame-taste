begin;

-- BoardgameTaste now welcomes teenagers. Legal consent remains versioned and
-- server-enforced, but the former blanket 18+ declaration is removed.
alter table public.account_consents
  drop column if exists age_over_18_confirmed_at;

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
  if new.raw_user_meta_data ->> 'terms_version' <> '2026-07-30'
    or new.raw_user_meta_data ->> 'privacy_version' <> '2026-07-30' then
    raise exception using
      errcode = '23514',
      message = 'versioned legal consent is required';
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
  return new;
end;
$$;

comment on table public.account_consents is
  'Immutable proof of the legal document versions accepted when an identity was created.';

commit;

