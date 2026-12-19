-- Claim to Pass: database setup for Supabase.
-- Paste all of this into Supabase > SQL Editor > New query, then press Run.
-- It is safe to run again.

-- 1. One table holds everything the site saves.
--    path is like data/users/<student id>/n_abc, stats/<student id>, asks/<student id>, news/<id> or cfg/<id>.
create table if not exists public.docs (
  path       text primary key,
  coll       text not null,
  id         text not null,
  data       jsonb not null default '{}'::jsonb,
  owner      uuid,
  updated_at timestamptz not null default now()
);
create index if not exists docs_coll_idx on public.docs (coll);

-- 2. Who is an admin. Add a row for each admin's sign-in email.
create table if not exists public.admins (email text primary key);
insert into public.admins (email) values ('jsurvey758@gmail.com') on conflict do nothing;
alter table public.admins enable row level security;   -- nobody can read or change this list from the website

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (
    select 1 from public.admins
    where lower(email) = lower(coalesce(auth.jwt() ->> 'email', ''))
  );
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- 3. Work out who owns each row from its path, so nobody can claim someone else's row.
create or replace function public.docs_fill() returns trigger
language plpgsql as $$
begin
  new.coll := regexp_replace(new.path, '/[^/]+$', '');
  new.id := regexp_replace(new.path, '^.*/', '');
  new.updated_at := now();
  if new.path like 'data/users/%' then
    new.owner := nullif(split_part(new.path, '/', 3), '')::uuid;
  elsif new.coll in ('asks', 'stats', 'subs') then
    new.owner := new.id::uuid;
  else
    new.owner := null;   -- news and cfg (question edits, settings) belong to the admins
  end if;
  return new;
end $$;
drop trigger if exists docs_fill on public.docs;
create trigger docs_fill before insert or update on public.docs
  for each row execute function public.docs_fill();

-- 4. The rules.
--    Students: read and write only their own rows.
--    Everyone: read MPEP news and admin question edits.
--    Admins: read and write everything (statistics, inbox replies, question edits, news).
--    subs/<student id> is the student's saving plan. Students can read their own but never change it:
--    only the payment function (which uses the service key) or an admin writes it.
alter table public.docs enable row level security;

drop policy if exists docs_read on public.docs;
create policy docs_read on public.docs for select
  using (coll in ('news', 'cfg') or owner = auth.uid() or public.is_admin());

drop policy if exists docs_insert on public.docs;
create policy docs_insert on public.docs for insert
  with check ((owner = auth.uid() and coll not in ('news', 'cfg', 'subs')) or public.is_admin());

drop policy if exists docs_update on public.docs;
create policy docs_update on public.docs for update
  using ((owner = auth.uid() and coll <> 'subs') or public.is_admin())
  with check ((owner = auth.uid() and coll not in ('news', 'cfg', 'subs')) or public.is_admin());

drop policy if exists docs_delete on public.docs;
create policy docs_delete on public.docs for delete
  using ((owner = auth.uid() and coll <> 'subs') or public.is_admin());

-- 5. Live updates, so open pages see admin edits and inbox replies without a refresh.
do $$ begin
  alter publication supabase_realtime add table public.docs;
exception when duplicate_object then null; when undefined_object then null; end $$;

-- 6. Private course files (questions, videos, exam PDFs) for config.js privateContent:true.
--    Only the admin and students whose patent bar plan is on can download them.
--    If the patent bar plan is switched off in Admin statistics, everyone can.
insert into storage.buckets (id, name, public) values ('course', 'course', false)
  on conflict (id) do nothing;

create or replace function public.has_course() returns boolean
language sql stable security definer set search_path = public as $$
  select public.is_admin()
    or not coalesce((select (data ->> 'pbOn')::boolean from public.docs where path = 'cfg/billing'), true)
    or exists (
      select 1 from public.docs
      where auth.uid() is not null
        and path = 'subs/' || auth.uid()::text
        and (data -> 'pb' ->> 'status') in ('active', 'trialing', 'past_due', 'comp')
        and coalesce((data -> 'pb' ->> 'until')::numeric, 9e15) > extract(epoch from now()) * 1000 - 3 * 86400000
    );
$$;
grant execute on function public.has_course() to anon, authenticated;

drop policy if exists course_read on storage.objects;
create policy course_read on storage.objects for select to anon, authenticated
  using (bucket_id = 'course' and public.has_course());
