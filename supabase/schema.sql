-- Run this in Supabase: SQL Editor -> New query
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  title text not null,
  interview_type text not null,
  role text not null,
  status text not null default 'completed',
  score int,
  transcript jsonb not null default '[]',
  feedback jsonb,
  created_at timestamptz not null default now()
);

alter table public.sessions enable row level security;

create policy "read own sessions" on public.sessions
  for select using (auth.uid() = user_id);
create policy "insert own sessions" on public.sessions
  for insert with check (auth.uid() = user_id);
create policy "delete own sessions" on public.sessions
  for delete using (auth.uid() = user_id);
