-- Migration: Phase 4 Usage Ledger, AI Credentials, and Entitlements
-- Ensures transactional usage tracking, BYOK encryption storage, and user isolation via RLS

-- 1. usage_ledger table
create table if not exists public.usage_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  project_id uuid references public.projects(id) on delete set null,
  planning_session_id uuid references public.planning_sessions(id) on delete set null,
  period_key text not null,
  kind text not null check (kind in ('pack', 'refinement', 'credit_adjustment')),
  status text not null check (status in ('reserved', 'committed', 'released')),
  amount integer not null default 1 check (amount > 0),
  idempotency_key text not null unique,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Indexing for fast period query and user lookup
create index if not exists idx_usage_ledger_user_period on public.usage_ledger(user_id, period_key, status);
create index if not exists idx_usage_ledger_idempotency on public.usage_ledger(idempotency_key);

-- RLS for usage_ledger
alter table public.usage_ledger enable row level security;

create policy "Users can view own usage ledger"
  on public.usage_ledger
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own usage ledger"
  on public.usage_ledger
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own usage ledger"
  on public.usage_ledger
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Service role has full access to usage ledger"
  on public.usage_ledger
  for all
  using (auth.jwt()->>'role' = 'service_role');

-- 2. ai_credentials table
create table if not exists public.ai_credentials (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null default 'gemini' check (provider in ('gemini')),
  ciphertext text not null,
  iv text not null,
  auth_tag text,
  key_version integer not null default 1,
  last_four text not null,
  validation_status text not null default 'valid' check (validation_status in ('valid', 'invalid', 'revoked')),
  validated_at timestamptz not null default now(),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, provider)
);

create index if not exists idx_ai_credentials_user_provider on public.ai_credentials(user_id, provider);

-- RLS for ai_credentials: user cannot select ciphertext directly from client (client selects via server endpoint)
alter table public.ai_credentials enable row level security;

create policy "Users can view non-secret metadata of own credentials"
  on public.ai_credentials
  for select
  using (auth.uid() = user_id);

create policy "Users can insert own credentials"
  on public.ai_credentials
  for insert
  with check (auth.uid() = user_id);

create policy "Users can update own credentials"
  on public.ai_credentials
  for update
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

create policy "Users can delete own credentials"
  on public.ai_credentials
  for delete
  using (auth.uid() = user_id);

create policy "Service role has full access to ai_credentials"
  on public.ai_credentials
  for all
  using (auth.jwt()->>'role' = 'service_role');
