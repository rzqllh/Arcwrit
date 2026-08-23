# Phase 5 — Pro Workflow & Billing Design

## 1. Objective
Deliver commercial billing via Midtrans, active Pro entitlement lifecycle, version history with structural diff/restore, and AI impact proposal workflows without compromising system integrity or deterministic contracts.

## 2. Core Decisions & Contracts

### 2.1 Pricing & Products
- `pro_30`: Rp 149.000 (30 hari akses Pro, 30 hosted packs).
- `pro_90`: Rp 399.000 (90 hari akses Pro, 3x30 hosted packs).
- Manual renewal at launch (no auto-recurring).

### 2.2 Payment Security & Webhook Signature
- Signature: `SHA-512(order_id + status_code + gross_amount + server_key)`.
- Server validates merchant order and amount before transition.
- Idempotent entitlement grant: duplicate webhooks do not double-activate or double-extend.
- Overlapping active entitlement extends from existing `ends_at`.

### 2.3 Pro Workflow & Version History
- Revision history is append-only.
- Restore creates a new revision with incremented `revision_number` and sets `current_revision_id`.
- Structural diff computes additions, removals, and modifications between revisions.
- AI impact proposals generate structured blueprint patch proposals with human approval gate before apply.

## 3. Database Schema
- `entitlements` table with RLS and user isolation.
- `payments` table with RLS and user isolation.
