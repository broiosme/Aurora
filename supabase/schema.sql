-- =========================================
-- AURORA SUPABASE SCHEMA
-- Jalankan di Supabase Dashboard > SQL Editor
-- Project: https://xsusgbpofarfdofeewkp.supabase.co
-- =========================================

-- Enable UUID generation
create extension if not exists "pgcrypto";

-- =========================================
-- 1. JOURNEY MILESTONES
-- =========================================
create table if not exists journey_milestones (
  id text primary key,
  date text,
  title text not null,
  subtitle text,
  tag text,
  icon text,
  color text,
  image_url text,
  description text,
  is_default boolean default false,
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
create index if not exists idx_journey_created on journey_milestones(created_at);

-- =========================================
-- 2. BUCKET ITEMS (static 8 items)
-- =========================================
create table if not exists bucket_items (
  id text primary key,
  title text not null,
  category text,
  icon text,
  description text
);

create table if not exists bucket_completions (
  id uuid primary key default gen_random_uuid(),
  bucket_id text references bucket_items(id) on delete cascade,
  is_completed boolean default false,
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now(),
  unique(bucket_id, owner_id)
);
create index if not exists idx_bucket_comp_owner on bucket_completions(owner_id);

-- =========================================
-- 3. SONGS (Playlist)
-- =========================================
create table if not exists songs (
  id text primary key,
  title text not null,
  artist text not null,
  spotify_id text,
  color text,
  memory text,
  date text,
  emoji text,
  tag text,
  is_favorite boolean default false,
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
create index if not exists idx_songs_owner on songs(owner_id);
create index if not exists idx_songs_fav on songs(is_favorite);

-- =========================================
-- 4. CHAPTERS (Book)
-- =========================================
create table if not exists chapters (
  id text primary key,
  chapter_number int not null,
  title text not null,
  author text,
  date text,
  content text not null,
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
create index if not exists idx_chapters_owner on chapters(owner_id);
create index if not exists idx_chapters_number on chapters(chapter_number);

-- =========================================
-- 5. TICKETS
-- =========================================
create table if not exists tickets (
  id text primary key,
  category text check (category in ('kencan','jalan','kuliner','bebas')),
  title text not null,
  location text,
  date text,
  code text unique not null,
  note text,
  theme text,
  used boolean default false,
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
create index if not exists idx_tickets_owner on tickets(owner_id);
create index if not exists idx_tickets_used on tickets(used);

-- =========================================
-- =========================================
-- 6. MEMORIES (Constellation Stars)
-- =========================================
create table if not exists memories (
  id text primary key,
  title text not null,
  date text,
  star_name text,
  x numeric not null default 50,
  y numeric not null default 50,
  importance text default 'normal',
  quote text,
  story text,
  fallback_color text default '#FFE29A',
  image_url text,
  owner_id uuid references auth.users(id) on delete cascade,
  created_at timestamptz default now()
);
create index if not exists idx_memories_owner on memories(owner_id);

-- STORAGE BUCKET (buat via Dashboard > Storage)
-- Bucket name: aurora-images (public)
-- Jika via SQL (jika ada permission):
-- insert into storage.buckets (id, name, public) values ('aurora-images', 'aurora-images', true) on conflict do nothing;
-- =========================================

-- =========================================
-- ROW LEVEL SECURITY (RLS)
-- Untuk Opsi B: Single Shared Account
-- Jika ingin mode dev public, comment semua enable RLS & policy, lalu re-enable nanti
-- =========================================

-- Journey
alter table journey_milestones enable row level security;
drop policy if exists "owner can do all journey" on journey_milestones;
create policy "owner can do all journey" on journey_milestones
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Bucket completions
alter table bucket_completions enable row level security;
drop policy if exists "owner can do all bucket_completions" on bucket_completions;
create policy "owner can do all bucket_completions" on bucket_completions
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Bucket items: read for all authenticated, insert hanya via seed/service_role
alter table bucket_items enable row level security;
drop policy if exists "authenticated can read bucket_items" on bucket_items;
create policy "authenticated can read bucket_items" on bucket_items
  for select using (auth.role() = 'authenticated');
drop policy if exists "owner can insert bucket_items" on bucket_items;
create policy "owner can insert bucket_items" on bucket_items
  for insert with check (auth.role() = 'authenticated');

-- Songs
alter table songs enable row level security;
drop policy if exists "owner can do all songs" on songs;
create policy "owner can do all songs" on songs
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Chapters
alter table chapters enable row level security;
drop policy if exists "owner can do all chapters" on chapters;
create policy "owner can do all chapters" on chapters
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Tickets
alter table tickets enable row level security;
drop policy if exists "owner can do all tickets" on tickets;
create policy "owner can do all tickets" on tickets
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- Memories
alter table memories enable row level security;
drop policy if exists "owner can do all memories" on memories;
create policy "owner can do all memories" on memories
  for all using (auth.uid() = owner_id) with check (auth.uid() = owner_id);

-- STORAGE RLS (jika bucket private, buat policy storage.objects)
-- Via Dashboard > Storage > Policies > New Policy:
-- Allow authenticated to INSERT/SELECT/DELETE on bucket aurora-images where owner = auth.uid()
-- Jika bucket public, skip storage RLS (public read)
