# Panduan Deployment Rangkai (Production & Staging)

Dokumen ini menjelaskan langkah-langkah deployment, konfigurasi environment, migrasi basis data, dan prosedur verifikasi operasional untuk platform **Rangkai**.

---

## 1. Arsitektur Infrastruktur

```
┌────────────────────────────────────────────────────────┐
│               Cloudflare Edge Infrastructure           │
│                                                        │
│  ┌─────────────────────────┐   ┌────────────────────┐  │
│  │ Cloudflare Static SPA   │   │ Cloudflare Workers │  │
│  │ (Vite React Client)     │   │ (Hono Edge API)    │  │
│  └───────────┬─────────────┘   └─────────┬──────────┘  │
└──────────────┼───────────────────────────┼─────────────┘
               │                           │
               ▼                           ▼
┌───────────────────────────────┐ ┌───────────────────────┐
│ Supabase PostgreSQL + Auth    │ │ Google Gemini AI      │
│ - Row-Level Security (RLS)    │ │ - Flash / Flash Lite  │
│ - Schema migrations 0001-0004 │ │ - BYOK AES-GCM Enc    │
└───────────────────────────────┘ └───────────────────────┘
                                           │
                                  ┌────────▼──────────────┐
                                  │ Midtrans Snap Gateway │
                                  │ - SHA-512 Webhooks    │
                                  │ - QRIS / GoPay / VA   │
                                  └───────────────────────┘
```

---

## 2. Prasyarat & Perangkat

- **Node.js**: v20.x atau lebih tinggi (LTS disarankan)
- **pnpm**: v9.x (`corepack enable pnpm`)
- **Cloudflare Wrangler CLI**: `npm install -g wrangler`
- **Supabase CLI**: `npm install -g supabase` (opsional untuk migrasi lokal)
- **Akun Layanan**:
  - Cloudflare (Workers & Pages/Assets)
  - Supabase (Project ID & Postgres Database)
  - Google Cloud / AI Studio (Gemini API Key)
  - Midtrans (Merchant ID, Server Key, Client Key)

---

## 3. Konfigurasi Basis Data & Migrasi Supabase

Rangkai menggunakan Supabase PostgreSQL dengan Row-Level Security (RLS) penuh.

### Langkah Migrasi:
Jalankan migrasi secara berurutan sesuai timestamp:
1. `supabase/migrations/202608230001_phase_1_projects.sql` — Tabel `projects` dan RLS tenant boundary.
2. `supabase/migrations/202608230002_phase_2_planning.sql` — Tabel `planning_sessions`, `answers`, dan `unresolved_decisions`.
3. `supabase/migrations/202608230003_phase_4_usage_and_credentials.sql` — Tabel `usage_records`, `user_ai_credentials` (AES-256-GCM), dan abuse control.
4. `supabase/migrations/202608230004_phase_5_billing_and_entitlements.sql` — Tabel `payments` dan `entitlements` dengan RLS & idempotent indexes.

### Perintah Migrasi (via Supabase CLI atau Dashboard SQL Editor):
```bash
supabase db push
# Atau eksekusi file SQL di Supabase Web Dashboard > SQL Editor
```

### Konfigurasi Auth Redirect URLs:
Pada Dashboard Supabase > Authentication > URL Configuration:
- **Site URL**: `https://rangkai.id` (atau domain staging / `http://localhost:5173`)
- **Redirect URLs**:
  - `https://rangkai.id/auth/callback`
  - `https://rangkai.id/**`
  - `https://staging.rangkai.id/auth/callback`
  - `https://staging.rangkai.id/**`
  - `https://*.pages.dev/auth/callback`
  - `https://*.pages.dev/**`
  - `http://localhost:5173/auth/callback` (untuk local dev)
  - `http://localhost:5173/**`

---

## 4. Konfigurasi Environment & Secrets

### Cloudflare Workers Secrets
Jalankan perintah berikut untuk menyimpan secret aman di Cloudflare:

```bash
# Supabase Backend Secrets
wrangler secret put SUPABASE_URL
wrangler secret put SUPABASE_ANON_KEY
wrangler secret put SUPABASE_SERVICE_ROLE_KEY

# Gemini AI API Key
wrangler secret put GEMINI_API_KEY

# BYOK 32-byte Encryption Key (AES-256-GCM)
# Generate: openssl rand -hex 32
wrangler secret put BYOK_ENCRYPTION_SECRET

# Midtrans Configuration
wrangler secret put MIDTRANS_SERVER_KEY
wrangler secret put MIDTRANS_IS_PRODUCTION
```

### Frontend Environment Variables (Vite Build)
Variabel publik untuk build client SPA (`apps/web/.env`):
```env
VITE_SUPABASE_URL=https://<your-project-id>.supabase.co
VITE_SUPABASE_ANON_KEY=<your-anon-key>
```

---

## 5. Konfigurasi Midtrans Payment Gateway

1. Masuk ke **Midtrans Merchant Portal** (Sandbox atau Production).
2. Buka **Settings > Configuration**:
   - **Payment Notification URL**: `https://<your-domain>/api/v1/webhooks/midtrans`
   - **Finish Redirect URL**: `https://<your-domain>/app/billing?status=finish`
   - **Unfinish Redirect URL**: `https://<your-domain>/app/billing?status=unfinish`
   - **Error Redirect URL**: `https://<your-domain>/app/billing?status=error`
3. Salin **Server Key** ke Cloudflare Secrets (`MIDTRANS_SERVER_KEY`).
4. Pastikan verifikasi signature SHA-512 aktif (ditangani otomatis oleh server Rangkai).

---

## 6. Build & Deploy Runbook

### Langkah 1: Validasi Kualitas & Build Bundle
```bash
# 1. Install dependencies
pnpm install --frozen-lockfile

# 2. Typecheck seluruh workspace
pnpm typecheck

# 3. Lint seluruh workspace
pnpm lint

# 4. Jalankan seluruh unit & integration test
pnpm test

# 5. Build bundle produksi
pnpm build
```

### Langkah 2: Deploy ke Cloudflare Workers
```bash
cd apps/web
wrangler deploy
```

---

## 7. Smoke Test & Verifikasi Pasca-Deployment

Setelah deployment selesai, lakukan pemeriksaan verifikasi:

1. **API Health Check**:
   ```bash
   curl -i https://<your-domain>/api/v1/health
   # Ekspektasi: HTTP 200 {"status":"ok"}
   ```
2. **Autentikasi & Sesi**:
   - Buka `https://<your-domain>`
   - Masuk menggunakan Magic Link / Email Auth
   - Pastikan diarahkan ke `/app` tanpa perulangan redirect
3. **Adaptive Builder**:
   - Masukkan ide baru di `/` atau `/app`
   - Jawab pertanyaan perencanaan hingga mencapai status `ready`
   - Buka `/app/project/:id/pack` dan verifikasi seluruh blueprint dan delivery phase muncul
4. **Export & AI Adapters**:
   - Buka `/app/project/:id/export`
   - Pilih target `Codex`, `Gemini`, atau `Claude Code`
   - Unduh ZIP dan pastikan integritas arsip valid
5. **Billing / Midtrans Snap**:
   - Buka `/app/billing`
   - Klik upgrade ke Pro 30 Hari
   - Pastikan Snap modal muncul dengan pilihan metode pembayaran Indonesia (QRIS / VA)

---

## 8. Prosedur Rollback

Jika ditemukan regresi kritis pada deployment produksi:

1. **Rollback Worker Version (Cloudflare Instant Rollback)**:
   ```bash
   wrangler rollback [VERSION_ID]
   ```
   Atau pilih deployment versi sebelumnya langsung dari dashboard Cloudflare Workers.
2. **Database Rollback**:
   Migrasi Rangkai dirancang secara backward-compatible. Jika perlu mengembalikan perubahan data, gunakan backup snapshot harian dari Supabase Dashboard.
