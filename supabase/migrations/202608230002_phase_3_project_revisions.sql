create table public.project_revisions (
  id uuid primary key default gen_random_uuid(),
  project_id uuid not null references public.projects (id) on delete cascade,
  revision_number integer not null check (revision_number > 0),
  canonical_pack jsonb not null,
  change_summary jsonb not null default '{}'::jsonb,
  source text not null default 'generation' check (source in ('generation', 'manual_edit', 'impact_patch', 'restore')),
  parent_revision_id uuid references public.project_revisions (id),
  created_by uuid not null references auth.users (id) on delete cascade,
  created_at timestamptz not null default now(),
  constraint project_revisions_project_number_key unique (project_id, revision_number)
);

create index project_revisions_project_idx on public.project_revisions (project_id, revision_number desc);

alter table public.project_revisions enable row level security;

create policy "Users can select own project revisions"
on public.project_revisions for select
using (auth.uid() = created_by);

create policy "Users can insert own project revisions"
on public.project_revisions for insert
with check (auth.uid() = created_by);
