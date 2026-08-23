create extension if not exists pgcrypto;

create table public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null,
  avatar_url text,
  locale text not null default 'id' check (locale in ('id', 'en')),
  status text not null default 'active' check (status in ('active', 'suspended', 'deleted')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users (id) on delete cascade,
  name text not null check (length(trim(name)) > 0),
  slug text not null check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  subtype text not null check (
    subtype in (
      'saas_web',
      'dashboard_internal',
      'ecommerce_pos',
      'landing_company',
      'community_content',
      'custom'
    )
  ),
  status text not null default 'draft' check (status in ('draft', 'planning', 'ready', 'archived')),
  planning_depth text not null default 'standard' check (planning_depth in ('quick', 'standard', 'deep')),
  engineering_style text not null default 'balanced' check (engineering_style in ('lean', 'balanced', 'rigorous')),
  output_language text not null default 'id' check (output_language in ('id', 'en')),
  current_revision_id uuid,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  archived_at timestamptz,
  constraint projects_owner_slug_key unique (owner_id, slug),
  constraint projects_archive_state_check check (
    (status = 'archived' and archived_at is not null)
    or (status <> 'archived' and archived_at is null)
  )
);

create index projects_owner_updated_idx on public.projects (owner_id, updated_at desc);
create index projects_owner_active_idx on public.projects (owner_id) where status <> 'archived';

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_set_updated_at
before update on public.profiles
for each row execute function public.set_updated_at();

create trigger projects_set_updated_at
before update on public.projects
for each row execute function public.set_updated_at();

create or replace function public.create_profile_for_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (user_id, display_name, avatar_url)
  values (
    new.id,
    coalesce(
      nullif(trim(new.raw_user_meta_data ->> 'full_name'), ''),
      split_part(coalesce(new.email, 'Pengguna Rangkai'), '@', 1)
    ),
    nullif(new.raw_user_meta_data ->> 'avatar_url', '')
  );
  return new;
end;
$$;

create trigger auth_user_created_profile
after insert on auth.users
for each row execute function public.create_profile_for_new_user();

create or replace function public.enforce_basic_active_project_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  active_count integer;
  activates_project boolean := false;
begin
  if tg_op = 'INSERT' then
    activates_project := new.status <> 'archived';
  elsif tg_op = 'UPDATE' then
    activates_project := old.status = 'archived' and new.status <> 'archived';
  end if;

  if not activates_project then
    return new;
  end if;

  perform pg_advisory_xact_lock(hashtextextended(new.owner_id::text, 0));

  select count(*)
  into active_count
  from public.projects
  where owner_id = new.owner_id
    and status <> 'archived'
    and id <> new.id;

  if active_count >= 3 then
    raise exception using
      errcode = 'P0001',
      message = 'PROJECT_LIMIT_REACHED';
  end if;

  return new;
end;
$$;

create trigger projects_enforce_basic_active_limit
before insert or update of status on public.projects
for each row execute function public.enforce_basic_active_project_limit();

alter table public.profiles enable row level security;
alter table public.projects enable row level security;

create policy profiles_select_own
on public.profiles for select
to authenticated
using ((select auth.uid()) = user_id);

create policy profiles_update_own
on public.profiles for update
to authenticated
using ((select auth.uid()) = user_id)
with check ((select auth.uid()) = user_id);

create policy projects_select_own
on public.projects for select
to authenticated
using ((select auth.uid()) = owner_id);

create policy projects_insert_own
on public.projects for insert
to authenticated
with check ((select auth.uid()) = owner_id);

create policy projects_update_own
on public.projects for update
to authenticated
using ((select auth.uid()) = owner_id)
with check ((select auth.uid()) = owner_id);

revoke all on table public.profiles from anon, authenticated;
revoke all on table public.projects from anon, authenticated;

grant select on table public.profiles to authenticated;
grant update (display_name, avatar_url, locale) on table public.profiles to authenticated;

grant select on table public.projects to authenticated;
grant insert (
  id,
  owner_id,
  name,
  slug,
  subtype,
  status,
  planning_depth,
  engineering_style,
  output_language
) on table public.projects to authenticated;
grant update (
  name,
  subtype,
  status,
  planning_depth,
  engineering_style,
  output_language,
  archived_at
) on table public.projects to authenticated;
