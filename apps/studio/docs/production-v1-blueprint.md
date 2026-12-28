# Arcwrit Studio — Production V1 Blueprint
**Status: DRAFT untuk review. Kontrak produk sudah locked; belum ada implementasi.**

## 1. Struktur project

Gua cek `rzqllh/Arcwrit`: root saat ini package CLI/skills berbasis Node, bukan frontend. Jadi Studio sebaiknya menjadi aplikasi terisolasi di `apps/studio/`, sementara `bin/`, `lib/`, `skills/`, `vendor/`, dan installer yang sudah ada tetap utuh. Tidak perlu migrasi besar-besaran root repo.

```text
Arcwrit/
├── bin/ · lib/ · skills/ · vendor/  # existing
├── apps/
│   └── studio/
│       ├── public/                # PWA icons, manifest, headers
│       ├── src/
│       │   ├── app/               # router, providers, shell, error boundary
│       │   ├── components/
│       │   │   ├── ui/            # shadcn/Radix primitives
│       │   │   ├── layout/        # responsive shell, nav, readiness sheet
│       │   │   └── feedback/      # toast, alerts, empty/error states
│       │   ├── features/
│       │   │   ├── projects/      # lifecycle project
│       │   │   ├── checklist/     # selection dan ordering
│       │   │   ├── interview/     # question flow & draft answers
│       │   │   ├── editor/        # draft, review, approval, revision
│       │   │   ├── decisions/     # linked questions & decisions
│       │   │   ├── export/        # eligibility, ZIP, file names
│       │   │   └── settings/      # theme, presets, backup/restore
│       │   ├── catalog/           # 41 template + question examples
│       │   ├── domain/            # Zod schemas, state machine, pure rules
│       │   ├── storage/           # Dexie, migrations, sync, repositories
│       │   ├── lib/               # markdown, secret warnings, helpers
│       │   └── styles/            # tokens + Tailwind build-time
│       ├── tests/e2e/
│       ├── package.json
│       ├── vite.config.ts
│       └── tsconfig.json
└── docs/                          # dokumentasi Arcwrit existing
```

File pakai kebab-case, unit test di samping modul. Antar-feature hanya lewat public `index.ts`. UI tidak boleh langsung query Dexie atau menentukan kelayakan export sendiri. Domain menjadi satu sumber aturan bisnis; storage hanya menangani persistensi.

**Routing:**
- `/projects` — daftar workspace
- `/projects/:id/checklist`
- `/projects/:id/interview/:docId/:questionId?`
- `/projects/:id/documents`
- `/projects/:id/documents/:docId`
- `/projects/:id/decisions`
- `/projects/:id/export`
- `/settings`

Desktop sidebar + inspector, mobile dock + readiness sheet. Route, data, dan tindakan tetap sama. Browser Back/Forward harus berfungsi tanpa kehilangan jawaban.

Build static `dist/` tanpa CDN atau backend, deploy hanya ke Cloudflare Pages setelah approval dan verifikasi. [Pages SPA fallback](<https://developers.cloudflare.com/pages/configuration/serving-pages/?utm_source=chatgpt.com>) mendukung deep-link selama tidak ada root `404.html` yang mematikan fallback.

---

## 2. Schema data final (usulan untuk approval)

Database `arcwrit-studio`, Dexie DB version 1, data schema version 1. Zod memvalidasi seluruh input import, migration dan perubahan domain. Tidak menyimpan seluruh workspace sebagai satu JSON blob.

### Object stores & field utama

| Store | Field / relasi |
|---|---|
| `projects` | `id`, `name`, `description`, `preset`, `isDemo`, `createdAt`, `updatedAt`, `revision` |
| `templates` | Custom saja: `id`, `projectId`, `filename`, `title`, `category`, `questions[]`, `revision` |
| `documents` | `id`, `projectId`, `templateId?`, `templateSnapshot`, `filename`, `title`, `origin`, `included`, `position`, `status`, `markdown`, `contentRevision`, `answerRevision`, `generatedFromAnswerRevision?`, `approvedRevision?`, `importReviewedRevision?`, `manualEdited`, `updatedAt`, `revision` |
| `answers` | Unique `(documentId, questionId)`, `committed` (answered/deferred/unanswered), `draftText`, `draftReason`, `draftDirty`, `revision` |
| `decisions` | `id`, `projectId`, `documentId?`, `questionId?`, `source` (manual/interview), `title`, `detail`, `state`, `revision` |
| `documentRevisions` | `id`, `documentId`, `markdown`, `contentRevision`, `reason`, `createdAt` |
| `preferences` | `key`, `value` — theme, accent, density, export exclusions per project |
| `migrationMeta` | `source`, `fingerprint`, `schemaVersion`, `importedAt`, `result` |

Index utama: `projectId` untuk documents/decisions/templates, `documentId` untuk revisions/answers, unik `(documentId, questionId)` untuk answers dan interview-linked decisions. UUID berbeda untuk setiap entitas; filename bukan identity. Built-in 41 template tersimpan di catalog bundle; dokumen menyimpan snapshot pertanyaan ber-ID stabil sehingga perubahan template tidak merusak jawaban lama.

### State machine dokumen

```text
PENDING → INTERVIEW → DRAFT → APPROVED
             ↑          ↓         ↓
             └── revisi jawaban ──┘
                        ↑
Import .md ──→ DRAFT ───┘
```

- **Pending:** dipilih dalam checklist, belum diwawancarai.
- **Interview:** jawaban tersimpan per pertanyaan — termasuk draft ketikan yang belum dikirim.
- **Draft:** Markdown dihasilkan atau diimpor; boleh kosong sementara, editor tetap terbuka.
- **Approved:** user menekan approve terhadap revision isi terkini setelah completion gate terpenuhi.
- Edit konten, revisi jawaban yang sudah dikomit atau restore snapshot membatalkan approval lama. Keputusan belum disetujui tidak boleh otomatis approved.

### Completion & export gate

Satu fungsi domain `getCompletion(document, answers, decisions)` mengembalikan status dan daftar alasan yang bisa ditindaklanjuti. Bukan pencocokan kalimat di Markdown.

**Dokumen interview:** semua pertanyaan terjawab, tidak ada draft jawaban belum dikomit, Markdown tidak kosong dan sinkron dengan revision jawaban, tidak ada keputusan terkait yang masih open, approval matches current content revision.

**Dokumen import .md:** simpan teks asli apa adanya, `origin=imported`, tanpa fallback questions. User review isi, konfirmasi kelengkapan dokumen secara eksplisit, baru approve revision itu. Tidak perlu generate ulang.

**ZIP:** `included && complete && approved && selected`. Row tidak memenuhi gate disabled, tombol Complete mengarah ke pertanyaan unresolved pertama atau review yang relevan. Filter ulang kelayakan saat klik Download. Default semua dokumen eligible dicentang; preferensi menyimpan *excluded IDs*, sehingga dokumen yang baru selesai otomatis tersedia. HANDOFF.md tetap template opsional. Tidak ada ZIP draft parsial.

### Proteksi perubahan & keputusan

- Generate pertama kali: isi draft dari jawaban.
- Regenerate setelah manual edit: tampilkan konfirmasi berisi dampak. Cancel tidak mengubah apa pun. Simpan snapshot sebelum replace; minimal satu versi bisa dipulihkan. Restore kembali ke Draft, bukan Approved.
- Decide later → buat/update satu Decision dengan relasi dokumen + pertanyaan yang unik. Jawaban definitif menyelesaikan pertanyaan/menandai keputusan resolved, bukan menyetujuinya diam-diam. Manual decisions bisa linked ke dokumen, diedit, dihapus secara eksplisit. Pertanyaan deferred tidak hilang saat decision dihapus; statusnya tetap unresolved.
- Uncheck template hanya mengubah `included=false` (data tidak dihapus). Delete custom template bersifat eksplisit; dokumen existing tetap punya snapshot independen. Delete project meminta konfirmasi dan melakukan penghapusan relasi atomik.

### Storage, conflict & migrasi

Debounce write per record ±300 ms, flush saat navigasi/blur dan perubahan visibility; tampilkan status Saving/Saved/Error yang nyata. Simpan draft jawaban per question, jangan serialisasi seluruh project per ketikan. IndexedDB adalah sumber data; React hanya membawa cache state.

[Dexie transactions](<https://dexie.org/docs/Transaction/Transaction?utm_source=chatgpt.com>) memastikan perubahan terkait atomik. [BroadcastChannel](<https://developer.mozilla.org/en-US/docs/Web/API/Broadcast_Channel_API?utm_source=chatgpt.com>) mengirim invalidation ID/revision antartab; tab membaca DB kembali. Update dengan expected revision; jika konflik, pertahankan kedua edit dan minta pilih versi, jangan overwrite diam-diam. Fallback re-read saat focus.

**Penting:** storage browser terikat origin. Preview ChatGPT Site dan domain Cloudflare Pages berbeda, jadi migrasi lama tidak bisa otomatis lintas origin. Export backup JSON V3 dari Settings lalu import ke production. Untuk data same-origin, importer legacy V1/V2/V3 mendeteksi schema, validasi, normalisasi ID/key & state, dedupe import dengan fingerprint, tulis atomik, dan pertahankan raw backup. Data invalid masuk recovery/export mentah, bukan mengakibatkan white screen. Approval legacy yang tidak punya bukti revision/completion ditandai Draft untuk review ulang.

Backup schema ber-version; batas ukuran dan jumlah entitas ditetapkan jelas. Tidak boleh drop data diam-diam atau mengklaim local storage permanen.

---

## 3. Checklist implementasi Fase 1

Fase ini menghasilkan domain yang benar dan teruji, bukan langsung production deployment. Gunakan test-first. Tidak perlu mengerjakan IndexedDB/PWA dua kali: definisikan kontrak storage + in-memory adapter untuk pengujian dahulu; adapter Dexie dibuat pada Fase 3.

**F1.01 — Baseline & kontrak**
- [ ] Inventaris source prototype V3 dan 41 template; simpan snapshot referensi.
- [ ] Scaffold workspace Studio terisolasi setelah ACC, tanpa merusak CLI Arcwrit.
- [ ] Definisikan schema Zod, ID, status, revision, question snapshots dan batas import.
- [ ] Unit test malformed data, duplicate IDs, whitespace, invalid states dan unknown schemaVersion.

**F1.02 — Document lifecycle**
- [ ] Implement single state machine untuk interview, draft, approve, reopen, import.
- [ ] Reproduksi editor kosong; buktikan tetap di editor setelah clear seluruh isi.
- [ ] Import Markdown byte-for-byte tanpa pertanyaan paksa, konfirmasi review, approve.
- [ ] Test invalidasi approval setelah edit dan perubahan jawaban, serta restore snapshot.

**F1.03 — Interview & decisions**
- [ ] Simpan draft answer/reason per question; navigasi Back, Forward, tab switch, resume tidak membuang input.
- [ ] Hubungkan Decide later ke Decision Log secara idempotent; update/resolution dua arah tanpa auto-approve.
- [ ] Regenerate preview dengan konfirmasi; cancel tidak mutasi, snapshot bisa restore.
- [ ] Test deferred flow, editing answer, pending draft, dan linked-decision deletion.

**F1.04 — Workspace CRUD**
- [ ] Project create/rename/edit/delete dengan validasi eksplisit & konfirmasi delete.
- [ ] Decision create/edit/link/delete/reopen/approve.
- [ ] Custom template create/edit questions/reorder/remove/permanent delete.
- [ ] Test isolation antarproject, relasi yang terhapus, custom template snapshots, duplicate import, serta nama kosong/spasi.

**F1.05 — Completeness & ZIP eligibility**
- [ ] Domain completion guard dengan structured reasons: unresolved question, uncommitted edit, stale draft, pending review, stale approval.
- [ ] Export selection default eligible; exclude manual tetap dihormati dan approval baru otomatis tersedia.
- [ ] Tombol Complete membuka unresolved pertama atau review.
- [ ] Test false positive dari teks “Open — not decided yet.” dan false negative setelah teks dihapus manual; draft/import berstatus belum approved dilarang.

**F1.06 — Recovery & migrasi**
- [ ] Buat fixture legacy nyata V1/V2/V3, schema normalizer, ID remapping, fingerprint dan laporan import.
- [ ] Simulasikan corrupt localStorage/JSON, duplicate keys, unsupported version, malformed answers, kegagalan transaksi dan kuota.
- [ ] Error Boundary tampilkan pemulihan yang bisa dipakai, bukan blank page. Backup asli tidak dihapus.
- [ ] Test migration berulang menghasilkan state yang sama, tanpa duplikasi atau data loss.

### Gate selesai Fase 1
- Semua unit/regression tests hijau pada exact commit.
- Typecheck, lint dan production build bersih.
- Tidak ada silent data overwrite, fake approval, export dokumen belum selesai, atau white screen pada input invalid.
- Review diff oleh verifier independen. Flow V3 dan katalog tetap utuh.
- Fase 2–5 tetap berurutan seperti kontrak lu; tidak merge/deploy sampai gate release final dan ACC.

**Keputusan sebelum build:** gua rekomendasikan Studio berada di `apps/studio/` dalam repo Arcwrit yang sama, dengan CLI existing tetap aman. Ini menghindari duplikasi dua produk tanpa mengubah cara kerja installer saat ini.

Blueprint ini siap direview. Belum ada file kode aplikasi yang gua ubah.

## Locked amendments — 2026-12-28 (owner approved)

1. Explicit Keep manual edits / Mark synced after review; align generation revision without replacement. Regeneration confirmation + snapshot.
2. Decisions enum open | resolved | approved. Definitive interview answer resolves linked decision; open linked manual/interview decisions block only their documents.
3. Built-in question snapshots independent; editing custom template propagates questions preserving matching question IDs and answers. Deleted questions do not affect survivors.
4. Revision conflicts: explicit reload latest / overwrite with this tab, retain displaced document content in bounded revisions. Full multi-tab DB adapter scheduled F3.
5. Independent apps/studio package/lock, root CLI npm pack isolation. Cloudflare Pages root apps/studio. PWA navigateFallback /index.html scheduled F3.
6. Max 15 snapshots per document; imported .md original review checkbox resets on content edit. Strict eligible ZIP; reserved names including COM/LPT variants, root/docs placement, nonblocking secret-type warnings. Per-project versioned backup retains all records. F1 no merge/deploy, no F2 before owner review.

### Phase 1 implementation boundary

The testable domain, temporary in-memory adapter, and connected React behavior harness are F1. Persisted IndexedDB, production router, full design migration, PWA/offline and polished Markdown/UI are later gates. No cloud/auth/AI. V3 HTML is reference only, never bundled or served as production code.
