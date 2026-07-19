-- Private, owner-scoped avatar storage. Application routes decode and
-- re-encode uploads before they reach this bucket, so only sanitized WebP
-- objects can be persisted.

begin;

alter table public.profiles
  add constraint profiles_avatar_owned_path
  check (
    avatar_path is null
    or avatar_path = user_id::text || '/avatar.webp'
  );

-- Hosted Supabase provisions the storage schema before project migrations.
-- Some local CLI versions initialise it afterwards; config.toml creates the
-- same private bucket there. Direct clients receive no bucket policy either
-- way because uploads are intentionally mediated by the authenticated API.
do $migration$
begin
  if to_regclass('storage.buckets') is not null then
    execute $sql$
      insert into storage.buckets (
        id, name, public, file_size_limit, allowed_mime_types
      ) values (
        'avatars', 'avatars', false, 2097152, array['image/webp']::text[]
      )
      on conflict (id) do update
      set public = excluded.public,
          file_size_limit = excluded.file_size_limit,
          allowed_mime_types = excluded.allowed_mime_types
    $sql$;
  end if;
end;
$migration$;

commit;
