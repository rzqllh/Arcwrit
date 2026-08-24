-- BYOK generations are still recorded in the usage ledger for auditability,
-- but they consume zero hosted credits. The original Phase 4 constraint used
-- amount > 0, which made every BYOK reservation fail even for service_role.

alter table public.usage_ledger
  drop constraint if exists usage_ledger_amount_check;

alter table public.usage_ledger
  add constraint usage_ledger_amount_check check (amount >= 0);
