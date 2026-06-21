-- Run this once in your Supabase project's SQL editor.
-- (Dashboard -> SQL Editor -> New query -> paste -> Run)

create table if not exists profiles (
  user_id uuid primary key references auth.users(id) on delete cascade,
  mode text default 'questions' check (mode in ('questions','summary')),
  location text,
  age text,
  education text,
  experience text,
  drivers_license text,
  skills text,
  desired_titles text,
  work_authorization text,
  relocate text,
  work_style text,
  salary_expectation text,
  availability text,
  summary text,
  updated_at timestamptz default now()
);

create table if not exists listing_sources (
  user_id uuid primary key references auth.users(id) on delete cascade,
  oauth_provider text,
  oauth_email text,
  oauth_access_token_enc text,
  oauth_refresh_token_enc text,
  oauth_connected_at timestamptz,
  oauth_last_scanned_at timestamptz,
  forwarding_address text unique,
  forwarding_connected_at timestamptz
);

create table if not exists settings (
  user_id uuid primary key references auth.users(id) on delete cascade,
  notify_email boolean default true,
  weekly_digest boolean default true
);

create table if not exists listings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references auth.users(id) on delete cascade,
  company text,
  title text,
  location text,
  employment_type text,
  source_url text,
  posted_at text,
  qualifies boolean,
  confidence numeric,
  tier_used int,
  reasoning text,
  missing_requirements text[],
  created_at timestamptz default now()
);

alter table profiles enable row level security;
alter table listing_sources enable row level security;
alter table settings enable row level security;
alter table listings enable row level security;

-- These policies are defense-in-depth. The API routes always filter by the
-- verified user id server-side using the service role key, but RLS means
-- that even if a key were ever exposed client-side, users still couldn't
-- read each other's rows.
create policy "own profile" on profiles for all using (auth.uid() = user_id);
create policy "own sources" on listing_sources for all using (auth.uid() = user_id);
create policy "own settings" on settings for all using (auth.uid() = user_id);
create policy "own listings" on listings for all using (auth.uid() = user_id);
