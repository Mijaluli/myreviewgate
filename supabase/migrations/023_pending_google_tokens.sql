-- A new Google signup's Business token, kept until its store row exists. Server-only: RLS on, no policies.
create table if not exists public.pending_google_tokens (
  user_id uuid primary key references auth.users(id) on delete cascade,
  access_token text not null,
  refresh_token text not null,
  expires_at timestamptz not null,
  updated_at timestamptz not null default now()
);
alter table public.pending_google_tokens enable row level security;
