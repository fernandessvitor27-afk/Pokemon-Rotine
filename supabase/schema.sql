create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  display_name text not null default '',
  avatar_path text,
  created_at timestamptz not null default now()
);

alter table public.profiles enable row level security;

drop policy if exists "Users can read their own profile" on public.profiles;
create policy "Users can read their own profile"
  on public.profiles for select to authenticated
  using (id = (select auth.uid()));

drop policy if exists "Users can create their own profile" on public.profiles;
create policy "Users can create their own profile"
  on public.profiles for insert to authenticated
  with check (id = (select auth.uid()));

drop policy if exists "Users can update their own profile" on public.profiles;
create policy "Users can update their own profile"
  on public.profiles for update to authenticated
  using (id = (select auth.uid()))
  with check (id = (select auth.uid()));

grant select, insert, update on public.profiles to authenticated;

create table if not exists public.study_data (
  user_id uuid primary key references auth.users(id) on delete cascade,
  tasks jsonb not null default '[]'::jsonb,
  subjects jsonb not null default '[]'::jsonb,
  routines jsonb not null default '[]'::jsonb,
  activities jsonb not null default '[]'::jsonb,
  essays jsonb not null default '[]'::jsonb,
  books jsonb not null default '[]'::jsonb,
  preferences jsonb not null default '{"displayName":"","palette":"cream"}'::jsonb,
  updated_at timestamptz not null default now()
);

alter table public.study_data
  add column if not exists activities jsonb not null default '[]'::jsonb,
  add column if not exists essays jsonb not null default '[]'::jsonb,
  add column if not exists books jsonb not null default '[]'::jsonb,
  add column if not exists preferences jsonb not null default '{"displayName":"","palette":"cream"}'::jsonb;

alter table public.study_data enable row level security;

drop policy if exists "Users can read their own study data" on public.study_data;
create policy "Users can read their own study data"
  on public.study_data for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists "Users can create their own study data" on public.study_data;
create policy "Users can create their own study data"
  on public.study_data for insert to authenticated
  with check (user_id = (select auth.uid()));

drop policy if exists "Users can update their own study data" on public.study_data;
create policy "Users can update their own study data"
  on public.study_data for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

grant select, insert, update on public.study_data to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'user-uploads',
  'user-uploads',
  false,
  5242880,
  array['image/png', 'image/jpeg', 'image/webp', 'image/gif']
)
on conflict (id) do update
set public = false,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

drop policy if exists "Users can read their own uploaded images" on storage.objects;
create policy "Users can read their own uploaded images"
  on storage.objects for select to authenticated
  using (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can upload images to their own folder" on storage.objects;
create policy "Users can upload images to their own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can update images in their own folder" on storage.objects;
create policy "Users can update images in their own folder"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  )
  with check (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

drop policy if exists "Users can delete images from their own folder" on storage.objects;
create policy "Users can delete images from their own folder"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'user-uploads'
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );
