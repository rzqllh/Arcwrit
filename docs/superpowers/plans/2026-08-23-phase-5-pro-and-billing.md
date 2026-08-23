# Phase 5 Implementation Plan — Pro Workflow & Billing

## Batch P5-A: Billing + Midtrans + Entitlement Activation
1. Create Supabase migration `202608230004_phase_5_billing_and_entitlements.sql`.
2. Implement `BillingStore` (`MemoryBillingStore` and `SupabaseBillingStore`) with entitlement status, checkout creation, payment updates, and idempotent entitlement grants.
3. Implement `MidtransService` for signature calculation/verification and Snap transaction creation.
4. Add `/api/v1/billing/checkout`, `/api/v1/billing/status`, and `/api/v1/webhooks/midtrans` routes.
5. Create Billing UI page `/app/billing` with plan status, upgrade cards, checkout trigger, and payment history.
6. Write unit and integration tests for billing lifecycle and webhook verification.

## Batch P5-B: Pro Workflow, Version History & Impact Proposals
1. Implement revision history, diff, and restore in `RevisionStore` and API endpoints:
   - `GET /api/v1/projects/:id/revisions`
   - `GET /api/v1/projects/:id/revisions/:revisionId/diff`
   - `POST /api/v1/projects/:id/revisions/:revisionId/restore`
2. Implement impact proposals:
   - `POST /api/v1/projects/:id/impact-proposals`
   - `POST /api/v1/projects/:id/impact-proposals/:proposalId/apply`
3. Add version history UI tab/modal in Project / Pack view.
4. Add Playwright E2E acceptance tests for Phase 5.
5. Verify exit gate, run full verification, and commit.
