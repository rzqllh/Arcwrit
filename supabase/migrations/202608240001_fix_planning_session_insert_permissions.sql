-- Fix runtime INSERT permission mismatch for planning session persistence.
--
-- The server currently uses the authenticated user's Supabase client and writes
-- created_at/updated_at explicitly when creating planning_sessions and answers.
-- Phase 2 intentionally revoked table-wide privileges, but its column-level
-- INSERT grants omitted these two columns. PostgreSQL therefore rejects an
-- otherwise RLS-valid insert with insufficient_privilege (42501).
--
-- Keep the existing owner-scoped RLS policies intact and grant only the two
-- missing columns needed by the current persistence layer.

grant insert (created_at, updated_at)
  on table public.planning_sessions
  to authenticated;

grant insert (created_at, updated_at)
  on table public.answers
  to authenticated;
