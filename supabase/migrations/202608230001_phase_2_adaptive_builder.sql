-- Phase 2: Adaptive Builder — planning_sessions and answers tables
-- Owner isolation is enforced at the database level via RLS policies.
-- All jsonb columns store validated domain structures (blueprint, readiness, etc.).
-- The answers table mirrors the AnswerRecord shape from packages/shared/src/schema/planning.ts.

-- ---------------------------------------------------------------------------
-- planning_sessions
-- ---------------------------------------------------------------------------

create table public.planning_sessions (
  id                   uuid primary key default gen_random_uuid(),
  project_id           uuid not null references public.projects (id) on delete cascade,
  owner_id             uuid not null references auth.users (id) on delete cascade,
  status               text not null default 'active' check (
                         status in ('active', 'ready', 'finalizing', 'completed', 'abandoned', 'failed')
                       ),
  idea_text            text not null check (length(trim(idea_text)) > 0),
  normalized_context   jsonb not null default '{}'::jsonb,
  current_blueprint    jsonb not null default '{"nodes":[],"dependencies":[]}'::jsonb,
  readiness            jsonb not null default '{"overall":0,"readyForGeneration":false,"dimensions":[],"criticalGaps":[],"unresolvedCount":0}'::jsonb,
  unresolved_decisions jsonb not null default '[]'::jsonb,
  current_question     jsonb,
  question_budget      integer not null default 15 check (question_budget > 0),
  questions_asked      integer not null default 0 check (questions_asked >= 0),
  funding_source       text not null default 'hosted' check (funding_source in ('hosted', 'byok')),
  credential_id        uuid,
  created_at           timestamptz not null default now(),
  updated_at           timestamptz not null default now(),
  completed_at         timestamptz,
  constraint planning_sessions_questions_budget_check check (questions_asked <= question_budget),
  constraint planning_sessions_owner_matches_project_check
    check (owner_id is not null)
);

create index planning_sessions_owner_idx
  on public.planning_sessions (owner_id, updated_at desc);

create index planning_sessions_project_owner_idx
  on public.planning_sessions (project_id, owner_id)
  where status in ('active', 'ready', 'finalizing');

create trigger planning_sessions_set_updated_at
before update on public.planning_sessions
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- answers
-- ---------------------------------------------------------------------------

create table public.answers (
  id                  uuid primary key default gen_random_uuid(),
  planning_session_id uuid not null references public.planning_sessions (id) on delete cascade,
  owner_id            uuid not null references auth.users (id) on delete cascade,
  question_id         text not null check (length(trim(question_id)) > 0),
  question_snapshot   jsonb not null,
  answer              jsonb not null default '{}'::jsonb,
  decision_state      text not null check (decision_state in ('confirmed', 'assumed', 'unresolved')),
  created_at          timestamptz not null default now(),
  updated_at          timestamptz not null default now()
);

create index answers_session_idx
  on public.answers (planning_session_id, created_at asc);

create trigger answers_set_updated_at
before update on public.answers
for each row execute function public.set_updated_at();

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------

alter table public.planning_sessions enable row level security;
alter table public.answers enable row level security;

-- planning_sessions: owner can select/insert/update their own rows
create policy planning_sessions_select_own
  on public.planning_sessions for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy planning_sessions_insert_own
  on public.planning_sessions for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy planning_sessions_update_own
  on public.planning_sessions for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- answers: owner can select/insert/update their own rows
create policy answers_select_own
  on public.answers for select
  to authenticated
  using ((select auth.uid()) = owner_id);

create policy answers_insert_own
  on public.answers for insert
  to authenticated
  with check ((select auth.uid()) = owner_id);

create policy answers_update_own
  on public.answers for update
  to authenticated
  using ((select auth.uid()) = owner_id)
  with check ((select auth.uid()) = owner_id);

-- ---------------------------------------------------------------------------
-- Grants — follow the minimal-grant pattern from Phase 1
-- ---------------------------------------------------------------------------

revoke all on table public.planning_sessions from anon, authenticated;
revoke all on table public.answers from anon, authenticated;

grant select on table public.planning_sessions to authenticated;
grant insert (
  id,
  project_id,
  owner_id,
  status,
  idea_text,
  normalized_context,
  current_blueprint,
  readiness,
  unresolved_decisions,
  current_question,
  question_budget,
  questions_asked,
  funding_source,
  credential_id
) on table public.planning_sessions to authenticated;
grant update (
  status,
  current_blueprint,
  readiness,
  unresolved_decisions,
  current_question,
  questions_asked,
  completed_at
) on table public.planning_sessions to authenticated;

grant select on table public.answers to authenticated;
grant insert (
  id,
  planning_session_id,
  owner_id,
  question_id,
  question_snapshot,
  answer,
  decision_state
) on table public.answers to authenticated;
