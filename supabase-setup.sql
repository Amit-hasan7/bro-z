-- HalvenMotos: Supabase setup (safe to run many times).
-- Supabase Dashboard -> SQL Editor -> New query -> paste all -> Run.

-- 1) Tables -----------------------------------------------------------
create table if not exists public.profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  display_name text default '',
  bio text default '',
  social_links jsonb default '[]'::jsonb,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

create table if not exists public.slides (
  user_id uuid primary key references auth.users(id) on delete cascade,
  name text,
  bike text,
  bike_year text,
  bike_engine text,
  bike_note text,
  image_path text not null,
  width int,
  height int,
  created_at timestamptz default now(),
  updated_at timestamptz default now()
);

-- tables আগে থেকে থাকলেও দরকারি column গুলো নিশ্চিত করা
alter table public.profiles add column if not exists display_name text default '';
alter table public.profiles add column if not exists bio text default '';
alter table public.profiles add column if not exists social_links jsonb default '[]'::jsonb;
alter table public.profiles add column if not exists created_at timestamptz default now();
alter table public.profiles add column if not exists updated_at timestamptz default now();
alter table public.slides add column if not exists name text;
alter table public.slides add column if not exists bike text;
alter table public.slides add column if not exists bike_year text;
alter table public.slides add column if not exists bike_engine text;
alter table public.slides add column if not exists bike_note text;
alter table public.slides add column if not exists width int;
alter table public.slides add column if not exists height int;
alter table public.slides add column if not exists created_at timestamptz default now();
alter table public.slides add column if not exists updated_at timestamptz default now();

-- 2) Row Level Security -----------------------------------------------
alter table public.profiles enable row level security;
alter table public.slides enable row level security;

-- পুরোনো/অবাঞ্ছিত policy থাকলে সব মুছে ফেলা — শুধু নিচের policy গুলোই থাকবে।
-- (নাহলে আগের কোনো permissive policy anon কে data পড়তে/লিখতে দিতে পারে।)
do $$
declare p record;
begin
  for p in
    select policyname, tablename
    from pg_policies
    where schemaname = 'public' and tablename in ('profiles', 'slides')
  loop
    execute format('drop policy if exists %I on public.%I', p.policyname, p.tablename);
  end loop;
end $$;

drop policy if exists "profiles read"   on public.profiles;
drop policy if exists "profiles insert" on public.profiles;
drop policy if exists "profiles update" on public.profiles;
drop policy if exists "profiles delete" on public.profiles;
create policy "profiles read"   on public.profiles for select to authenticated using (true);
create policy "profiles insert" on public.profiles for insert to authenticated with check (auth.uid() = user_id);
create policy "profiles update" on public.profiles for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "profiles delete" on public.profiles for delete to authenticated using (auth.uid() = user_id);

drop policy if exists "slides read"   on public.slides;
drop policy if exists "slides insert" on public.slides;
drop policy if exists "slides update" on public.slides;
drop policy if exists "slides delete" on public.slides;
create policy "slides read"   on public.slides for select to authenticated using (true);
create policy "slides insert" on public.slides for insert to authenticated with check (auth.uid() = user_id);
create policy "slides update" on public.slides for update to authenticated using (auth.uid() = user_id) with check (auth.uid() = user_id);
create policy "slides delete" on public.slides for delete to authenticated using (auth.uid() = user_id);

-- 3) Storage bucket (public images) -----------------------------------
insert into storage.buckets (id, name, public)
values ('bike-slides', 'bike-slides', true)
on conflict (id) do update set public = true;

drop policy if exists "bike-slides read"   on storage.objects;
drop policy if exists "bike-slides insert" on storage.objects;
drop policy if exists "bike-slides update" on storage.objects;
drop policy if exists "bike-slides delete" on storage.objects;
create policy "bike-slides read"   on storage.objects for select using (bucket_id = 'bike-slides');
create policy "bike-slides insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'bike-slides' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "bike-slides update" on storage.objects for update to authenticated
  using (bucket_id = 'bike-slides' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "bike-slides delete" on storage.objects for delete to authenticated
  using (bucket_id = 'bike-slides' and (storage.foldername(name))[1] = auth.uid()::text);

-- 4) Verification — RLS অবশ্যই ON থাকতে হবে (দুটোই true) ----------------
-- লগইন ছাড়া কেউ যেন slides/profiles পড়তে/লিখতে না পারে।
select tablename, rowsecurity
from pg_tables
where schemaname = 'public' and tablename in ('profiles', 'slides');

select tablename, policyname, roles, cmd
from pg_policies
where schemaname = 'public' and tablename in ('profiles', 'slides')
order by tablename, cmd;
