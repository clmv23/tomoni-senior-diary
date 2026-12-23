-- Tomoni: tables, security rules, private file buckets and the seal function.
-- Run this once in Supabase: SQL Editor > New query > paste everything > Run.

begin;

-- ---------------------------------------------------------------------------
-- 1. Diary
-- ---------------------------------------------------------------------------

create table public.diary_entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  body text not null default '' check (char_length(body) <= 5000),
  entry_date date not null,
  mood text not null check (
    mood in ('happy', 'proud', 'calm', 'hopeful', 'nervous', 'tired', 'sad')
  ),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, entry_date), -- one page per day
  unique (id, user_id)          -- lets entry_media check the owner
);

-- The slot decides the file name, so the limits below cannot be exceeded:
-- 3 photos, 1 voice recording and 1 video per page.
create table public.entry_media (
  id uuid primary key default gen_random_uuid(),
  entry_id uuid not null,
  user_id uuid not null default auth.uid(),
  kind text not null check (kind in ('photo', 'voice', 'video')),
  position smallint not null default 0,
  path text not null generated always as (
    user_id::text || '/' || entry_id::text || '/' || kind || '-' || position::text
  ) stored,
  duration_seconds smallint,
  size_bytes integer not null check (size_bytes > 0),
  created_at timestamptz not null default now(),
  foreign key (entry_id, user_id)
    references public.diary_entries (id, user_id) on delete cascade,
  unique (entry_id, kind, position),
  check (
    (kind = 'photo' and position between 0 and 2 and duration_seconds is null)
    or (kind = 'voice' and position = 0
        and duration_seconds is not null and duration_seconds between 1 and 180)
    or (kind = 'video' and position = 0
        and duration_seconds is not null and duration_seconds between 1 and 60)
  )
);

create function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create trigger diary_entries_updated_at
  before update on public.diary_entries
  for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- 2. Time capsules
-- ---------------------------------------------------------------------------

-- Visible while sealed. Nothing from the contents belongs in this table.
create table public.capsules (
  id uuid primary key,
  user_id uuid not null references auth.users (id) on delete cascade,
  title text not null check (char_length(btrim(title)) between 1 and 120),
  open_at timestamptz not null,
  sealed_at timestamptz not null default now()
);

create index capsules_user_open_idx on public.capsules (user_id, open_at);

-- The three tables below are locked until open_at.
create table public.capsule_letters (
  capsule_id uuid primary key references public.capsules (id) on delete cascade,
  letter text not null check (char_length(btrim(letter)) between 1 and 20000)
);

create table public.capsule_entries (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  position smallint not null,
  title text not null,
  body text not null,
  entry_date date not null,
  mood text not null,
  unique (capsule_id, position)
);

create table public.capsule_media (
  id uuid primary key default gen_random_uuid(),
  capsule_id uuid not null references public.capsules (id) on delete cascade,
  capsule_entry_id uuid not null references public.capsule_entries (id) on delete cascade,
  kind text not null,
  position smallint not null,
  path text not null unique,
  duration_seconds smallint
);

create index capsule_media_capsule_idx on public.capsule_media (capsule_id);
create index capsule_media_entry_idx on public.capsule_media (capsule_entry_id);

-- ---------------------------------------------------------------------------
-- 3. Row Level Security
-- ---------------------------------------------------------------------------

alter table public.diary_entries enable row level security;
alter table public.entry_media enable row level security;
alter table public.capsules enable row level security;
alter table public.capsule_letters enable row level security;
alter table public.capsule_entries enable row level security;
alter table public.capsule_media enable row level security;

-- Start from zero access, then give only what the app needs.
revoke all on
  public.diary_entries, public.entry_media, public.capsules,
  public.capsule_letters, public.capsule_entries, public.capsule_media
from public, anon, authenticated;

grant select, delete on public.diary_entries to authenticated;
grant insert (id, title, body, entry_date, mood) on public.diary_entries to authenticated;
grant update (title, body, entry_date, mood) on public.diary_entries to authenticated;

grant select, delete on public.entry_media to authenticated;
grant insert (entry_id, kind, position, duration_seconds, size_bytes)
  on public.entry_media to authenticated;

-- No insert or update on capsule tables: seal_capsule() is the only way in.
grant select, delete on public.capsules to authenticated;
grant select on
  public.capsule_letters, public.capsule_entries, public.capsule_media
to authenticated;

create policy "Read own entries" on public.diary_entries
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Create own entries" on public.diary_entries
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Edit own entries" on public.diary_entries
  for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "Delete own entries" on public.diary_entries
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Read own media" on public.entry_media
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Add own media" on public.entry_media
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "Delete own media" on public.entry_media
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "Read own capsules" on public.capsules
  for select to authenticated using (user_id = (select auth.uid()));
create policy "Delete own capsules" on public.capsules
  for delete to authenticated using (user_id = (select auth.uid()));

-- now() is the database clock, so changing the date on a phone does nothing.
create policy "Read letter after open date" on public.capsule_letters
  for select to authenticated using (
    exists (
      select 1 from public.capsules c
      where c.id = capsule_id and c.user_id = (select auth.uid()) and c.open_at <= now()
    )
  );
create policy "Read entries after open date" on public.capsule_entries
  for select to authenticated using (
    exists (
      select 1 from public.capsules c
      where c.id = capsule_id and c.user_id = (select auth.uid()) and c.open_at <= now()
    )
  );
create policy "Read media after open date" on public.capsule_media
  for select to authenticated using (
    exists (
      select 1 from public.capsules c
      where c.id = capsule_id and c.user_id = (select auth.uid()) and c.open_at <= now()
    )
  );

-- ---------------------------------------------------------------------------
-- 4. Private file buckets
--    diary-media:   <user id>/<entry id>/<slot>
--    capsule-media: <user id>/<capsule id>/<entry id>/<slot>
-- ---------------------------------------------------------------------------

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('diary-media', 'diary-media', false, 26214400,
    array['image/jpeg', 'image/png', 'image/webp',
          'audio/webm', 'audio/mp4', 'audio/ogg', 'video/webm', 'video/mp4']),
  ('capsule-media', 'capsule-media', false, 26214400,
    array['image/jpeg', 'image/png', 'image/webp',
          'audio/webm', 'audio/mp4', 'audio/ogg', 'video/webm', 'video/mp4']);

create policy "Diary files: read own" on storage.objects
  for select to authenticated using (
    bucket_id = 'diary-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

create policy "Diary files: add to own page" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'diary-media'
    and exists (
      select 1
      from public.diary_entries e
      cross join unnest(array['photo-0', 'photo-1', 'photo-2', 'voice-0', 'video-0']) as slot
      where e.user_id = (select auth.uid())
        and objects.name = e.user_id::text || '/' || e.id::text || '/' || slot
    )
  );

create policy "Diary files: delete own" on storage.objects
  for delete to authenticated using (
    bucket_id = 'diary-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- True when the path belongs to a capsule that still exists, sealed or opened.
-- Runs with owner rights but only answers for the caller's own folder.
create function public.capsule_exists_for_path(object_name text)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.capsules c
    where c.id::text = split_part(object_name, '/', 2)
      and split_part(object_name, '/', 1) = (select auth.uid())::text
  );
$$;

-- Copies can be added only before the capsule is sealed, and only for a file
-- that really exists on one of the user's own diary pages.
create policy "Capsule files: add before sealing" on storage.objects
  for insert to authenticated with check (
    bucket_id = 'capsule-media'
    and split_part(name, '/', 2) ~ '^[0-9a-f]{8}-([0-9a-f]{4}-){3}[0-9a-f]{12}$'
    and not public.capsule_exists_for_path(name)
    and exists (
      select 1 from public.entry_media m
      where m.user_id = (select auth.uid())
        and objects.name = m.user_id::text || '/' || split_part(objects.name, '/', 2)
          || '/' || m.entry_id::text || '/' || m.kind || '-' || m.position::text
    )
  );

create policy "Capsule files: read after open date" on storage.objects
  for select to authenticated using (
    bucket_id = 'capsule-media'
    and exists (
      select 1
      from public.capsule_media m
      join public.capsules c on c.id = m.capsule_id
      where m.path = objects.name
        and c.user_id = (select auth.uid())
        and c.open_at <= now()
    )
  );

-- Cleanup after a failed seal or a deleted capsule. Storage has to find a file
-- before deleting it, so this select rule works only during a delete request.
create policy "Capsule files: find leftovers to delete" on storage.objects
  for select to authenticated using (
    bucket_id = 'capsule-media'
    and storage.operation() like '%object.delete%'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not public.capsule_exists_for_path(name)
  );

create policy "Capsule files: delete leftovers" on storage.objects
  for delete to authenticated using (
    bucket_id = 'capsule-media'
    and (storage.foldername(name))[1] = (select auth.uid())::text
    and not public.capsule_exists_for_path(name)
  );

-- ---------------------------------------------------------------------------
-- 5. Sealing: everything is saved together, or nothing is
-- ---------------------------------------------------------------------------

create function public.seal_capsule(
  p_capsule_id uuid,
  p_title text,
  p_letter text,
  p_open_on date,
  p_entry_ids uuid[]
)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_user uuid := auth.uid();
  v_today date := (now() at time zone 'Asia/Manila')::date;
  v_ids uuid[];
  v_locked integer;
begin
  if v_user is null then
    raise exception 'not_logged_in';
  end if;

  if p_capsule_id is null then
    raise exception 'missing_capsule_id';
  end if;

  if p_open_on is null or p_open_on <= v_today
     or p_open_on > (v_today + interval '50 years')::date then
    raise exception 'invalid_open_date';
  end if;

  select coalesce(array_agg(distinct x), '{}') into v_ids
  from unnest(p_entry_ids) as x where x is not null;

  if cardinality(v_ids) > 100 then
    raise exception 'too_many_entries';
  end if;

  -- Lock the chosen pages so they cannot change while we copy them.
  perform 1 from public.diary_entries e
  where e.id = any (v_ids) and e.user_id = v_user
  for update;
  get diagnostics v_locked = row_count;

  if v_locked <> cardinality(v_ids) then
    raise exception 'entry_not_found';
  end if;

  -- Every photo, voice and video must already have a fresh copy. The time limit
  -- stops leftovers of a deleted capsule from being sealed again and read early.
  if exists (
    select 1 from public.entry_media m
    where m.entry_id = any (v_ids)
      and not exists (
        select 1 from storage.objects o
        where o.bucket_id = 'capsule-media'
          and o.name = v_user::text || '/' || p_capsule_id::text || '/'
            || m.entry_id::text || '/' || m.kind || '-' || m.position::text
          and o.created_at > now() - interval '1 hour'
      )
  ) then
    raise exception 'media_copy_missing';
  end if;

  insert into public.capsules (id, user_id, title, open_at)
  values (
    p_capsule_id, v_user, btrim(p_title),
    p_open_on::timestamp at time zone 'Asia/Manila' -- 12:00 AM Philippine time
  );

  insert into public.capsule_letters (capsule_id, letter)
  values (p_capsule_id, p_letter);

  with picked as (
    select e.*, (row_number() over (order by e.entry_date))::smallint as pos
    from public.diary_entries e
    where e.id = any (v_ids)
  ), copied as (
    insert into public.capsule_entries (capsule_id, position, title, body, entry_date, mood)
    select p_capsule_id, pos, title, body, entry_date, mood from picked
    returning id, position
  )
  insert into public.capsule_media
    (capsule_id, capsule_entry_id, kind, position, path, duration_seconds)
  select p_capsule_id, c.id, m.kind, m.position,
    v_user::text || '/' || p_capsule_id::text || '/'
      || m.entry_id::text || '/' || m.kind || '-' || m.position::text,
    m.duration_seconds
  from copied c
  join picked p on p.pos = c.position
  join public.entry_media m on m.entry_id = p.id;

  return p_capsule_id;
end;
$$;

revoke all on function public.seal_capsule(uuid, text, text, date, uuid[]) from public, anon;
grant execute on function public.seal_capsule(uuid, text, text, date, uuid[]) to authenticated;
revoke all on function public.capsule_exists_for_path(text) from public, anon;
grant execute on function public.capsule_exists_for_path(text) to authenticated;
revoke all on function public.set_updated_at() from public, anon, authenticated;

commit;
