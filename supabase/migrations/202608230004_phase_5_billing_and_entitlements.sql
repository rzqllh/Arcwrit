-- Phase 5: Billing, Payments & Entitlements

create table if not exists public.entitlements (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  plan text not null default 'pro' check (plan in ('pro')),
  status text not null default 'active' check (status in ('pending', 'active', 'expired', 'revoked')),
  starts_at timestamptz not null default timezone('utc'::text, now()),
  ends_at timestamptz not null,
  hosted_pack_limit integer not null default 30,
  source_payment_id uuid null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  merchant_order_id text not null unique,
  midtrans_transaction_id text null,
  product_id text not null check (product_id in ('pro_30', 'pro_90')),
  duration_days integer not null check (duration_days in (30, 90)),
  amount_idr integer not null,
  status text not null default 'pending' check (status in ('pending', 'settled', 'failed', 'expired', 'cancelled')),
  raw_status_code text null,
  settled_at timestamptz null,
  created_at timestamptz not null default timezone('utc'::text, now()),
  updated_at timestamptz not null default timezone('utc'::text, now())
);

-- Enable RLS
alter table public.entitlements enable row level security;
alter table public.payments enable row level security;

-- Entitlements RLS policies
create policy "Users can view their own entitlements"
  on public.entitlements
  for select
  using (auth.uid() = user_id);

-- Payments RLS policies
create policy "Users can view their own payments"
  on public.payments
  for select
  using (auth.uid() = user_id);

-- Indices
create index if not exists idx_entitlements_user_status on public.entitlements(user_id, status);
create index if not exists idx_payments_user_status on public.payments(user_id, status);
create index if not exists idx_payments_order_id on public.payments(merchant_order_id);
