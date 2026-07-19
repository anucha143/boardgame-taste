begin;

create or replace function public.save_account_state_v4(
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
begin
  if jsonb_typeof(p_state #> '{profile,showInterests}') <> 'boolean'
    or jsonb_typeof(p_state #> '{profile,showLibrary}') <> 'boolean' then
    raise exception using errcode = '22023', message = 'invalid granular privacy settings';
  end if;

  v_next_revision := public.save_account_state_v3(
    p_expected_revision,
    p_state,
    p_locale,
    p_complete_onboarding
  );
  if v_next_revision is null then
    return null;
  end if;

  update public.profile_privacy_settings
  set interests_visibility = case
        when (p_state #>> '{profile,showInterests}')::boolean then 'public'
        else 'private'
      end,
      library_visibility = case
        when (p_state #>> '{profile,showLibrary}')::boolean then 'public'
        else 'private'
      end
  where user_id = v_user_id;

  return v_next_revision;
end;
$$;

revoke all on function public.save_account_state_v3(bigint, jsonb, text, boolean) from authenticated;
revoke all on function public.save_account_state_v4(bigint, jsonb, text, boolean) from public;
grant execute on function public.save_account_state_v4(bigint, jsonb, text, boolean) to authenticated;

create or replace function public.moderate_profile_report(
  p_report_id uuid,
  p_action text,
  p_reason text,
  p_content_field text default null
)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  target_report public.profile_reports%rowtype;
  removed_avatar_path text;
begin
  if not public.is_moderator() then
    raise exception using errcode = '42501', message = 'moderator role required';
  end if;
  if p_action not in ('dismiss', 'hide_profile', 'remove_content', 'suspend_account') then
    raise exception using errcode = '22023', message = 'invalid moderation action';
  end if;
  if nullif(trim(p_reason), '') is null
    or char_length(trim(p_reason)) not between 3 and 2000 then
    raise exception using errcode = '22023', message = 'moderation reason is required';
  end if;
  if p_action = 'remove_content'
    and p_content_field not in ('bio', 'avatar', 'area', 'contact_links') then
    raise exception using errcode = '22023', message = 'invalid content field';
  end if;
  if p_action <> 'remove_content' and p_content_field is not null then
    raise exception using errcode = '22023', message = 'content field is not applicable';
  end if;

  select * into target_report
  from public.profile_reports
  where id = p_report_id and status = 'open'
  for update;

  if target_report.id is null then
    raise exception using errcode = 'P0002', message = 'open report not found';
  end if;

  if target_report.reported_user_id is not null then
    if p_action = 'hide_profile' then
      update public.profiles
      set profile_visibility = 'private'
      where user_id = target_report.reported_user_id;
    elsif p_action = 'suspend_account' then
      update public.profiles
      set account_status = 'suspended', profile_visibility = 'private'
      where user_id = target_report.reported_user_id;
    elsif p_action = 'remove_content' then
      if p_content_field = 'bio' then
        update public.profiles set bio = ''
        where user_id = target_report.reported_user_id;
      elsif p_content_field = 'avatar' then
        select avatar_path into removed_avatar_path
        from public.profiles
        where user_id = target_report.reported_user_id;
        update public.profiles set avatar_path = null
        where user_id = target_report.reported_user_id;
      elsif p_content_field = 'area' then
        update public.profiles set broad_area = null
        where user_id = target_report.reported_user_id;
        update public.profile_privacy_settings set area_visibility = 'private'
        where user_id = target_report.reported_user_id;
      elsif p_content_field = 'contact_links' then
        update public.profiles set contact_links = '{}'::jsonb
        where user_id = target_report.reported_user_id;
        update public.profile_privacy_settings set contact_visibility = 'private'
        where user_id = target_report.reported_user_id;
      end if;
    end if;
  end if;

  update public.profile_reports
  set status = 'resolved',
      resolution = trim(p_reason),
      resolved_at = timezone('utc', now()),
      resolved_by = auth.uid()
  where id = target_report.id;

  insert into public.audit_events (
    actor_user_id, subject_user_id, event_type, metadata
  ) values (
    auth.uid(),
    target_report.reported_user_id,
    'moderation.report.' || p_action,
    jsonb_strip_nulls(jsonb_build_object(
      'reportId', target_report.id,
      'reason', trim(p_reason),
      'contentField', p_content_field
    ))
  );

  return jsonb_strip_nulls(jsonb_build_object(
    'id', target_report.id,
    'status', 'resolved',
    'action', p_action,
    'removedAvatarPath', removed_avatar_path
  ));
end;
$$;

revoke all on function public.resolve_profile_report(uuid, text, text) from authenticated;
revoke all on function public.moderate_profile_report(uuid, text, text, text) from public;
grant execute on function public.moderate_profile_report(uuid, text, text, text) to authenticated;

comment on function public.save_account_state_v4(bigint, jsonb, text, boolean) is
  'Current atomic account writer with ordered pins and independent interests/library visibility.';
comment on function public.moderate_profile_report(uuid, text, text, text) is
  'Audited moderator-only actions for dismissing, hiding, removing a specific public profile field, or suspending an account.';

commit;
