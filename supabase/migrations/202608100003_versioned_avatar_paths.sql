-- Keep legacy avatar references valid while allowing immutable, versioned
-- object names. A new path per upload prevents an edge cache from serving the
-- previous image after a successful replacement.

begin;

alter table public.profiles
  drop constraint if exists profiles_avatar_owned_path;

alter table public.profiles
  add constraint profiles_avatar_owned_path
  check (
    avatar_path is null
    or avatar_path = user_id::text || '/avatar.webp'
    or avatar_path ~ (
      '^' || user_id::text ||
      E'/avatar-[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.webp$'
    )
  );

commit;
