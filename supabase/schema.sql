-- Chạy file SQL này trong Supabase SQL Editor để tạo bảng lưu trữ cho LeetCode Tracker

create table if not exists public.tracker_profiles (
  username text primary key,
  total_solved integer not null default 0,
  easy_solved integer not null default 0,
  medium_solved integer not null default 0,
  hard_solved integer not null default 0,
  submission_calendar jsonb not null default '{}'::jsonb,
  skipped_slugs text[] not null default '{}',
  last_synced_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.tracker_submissions (
  id text primary key, -- format: "<username>:<titleSlug>:<timestamp>"
  username text not null references public.tracker_profiles(username) on delete cascade,
  title text not null,
  title_slug text not null,
  lang text not null,
  submitted_at bigint not null,
  created_at timestamptz not null default now()
);

create index if not exists idx_tracker_submissions_username_submitted_at
  on public.tracker_submissions (username, submitted_at desc);

-- Bật RLS (API Route phía server dùng SUPABASE_SERVICE_ROLE_KEY sẽ bypass RLS an toàn)
alter table public.tracker_profiles enable row level security;
alter table public.tracker_submissions enable row level security;

