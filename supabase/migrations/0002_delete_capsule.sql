-- Tomoni: delete a capsule together with its files.
-- Run this once, after 0001_init.sql: SQL Editor > New query > paste everything > Run.
--
-- The contents of a sealed capsule are locked, so the app cannot know which files
-- it holds. This deletes the capsule and returns the file paths, so the app can
-- remove them from storage. The files stay unreadable the whole time.

create function public.delete_capsule(p_capsule_id uuid)
returns text[]
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_paths text[];
begin
  perform 1 from public.capsules c
  where c.id = p_capsule_id and c.user_id = auth.uid()
  for update;
  if not found then
    return '{}'; -- Already deleted, or not yours.
  end if;

  select coalesce(array_agg(m.path), '{}') into v_paths
  from public.capsule_media m where m.capsule_id = p_capsule_id;

  delete from public.capsules c where c.id = p_capsule_id;
  return v_paths;
end;
$$;

revoke all on function public.delete_capsule(uuid) from public, anon;
grant execute on function public.delete_capsule(uuid) to authenticated;
