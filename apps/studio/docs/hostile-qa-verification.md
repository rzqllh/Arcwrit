# Hostile QA acceptance gate — 29 Dec 2026

Baseline: production `e61b48c6171bdb5629e7cac5b4877aef9d3d0155` (PR #11). All fixtures are synthetic and browser tests use fresh contexts at localhost. No production user records are read or mutated. This candidate is not released.

| Risk / invariant | Evidence | Status |
|---|---|---|
| Empty Markdown / imported approval reset | Existing domain/editor tests; hostile real browser erases and retypes exact UTF-8 Markdown; `Approve` remains disabled until explicit complete review | PASS |
| Oversized import / long Unicode text and filename / sanitization | Browser refuses 1,000,001 bytes, imports long unbroken token + emoji and Japanese, verifies unsafe link/script not emitted, reflow remains 320px | PASS after CSS fix |
| Interview draft navigation and persisted recovery | Existing component/router tests plus real browser Back and saved tab close/reopen; answer/reason preserved and remains unconfirmed | PASS |
| Strict ZIP offline | Real service worker controls page, browser transport offline, reload exact Export deep-link, unapproved checkbox disabled; downloaded archive contains only explicitly approved imported UTF-8 Markdown, byte identical | PASS |
| Actual same-origin two-tab update | Clean export observer receives IndexedDB/BroadcastChannel updates; editing approved document revokes export; re-review and approval restores selection | PASS |
| Conflicting edits / restore | Existing deterministic two-writer overwrite test preserves displaced Markdown snapshot; new mixed metadata + Markdown conflict refuses overwrite, preserves local and durable copies | PASS |
| Storage quota / transaction rollback | Simulated `QuotaExceededError` from database commit boundary, actual draft backup and unchanged prior disk checked; stale second write rolls back first project and fingerprint within real Dexie/fake-indexeddb transaction | PASS |
| Corrupt startup | Real fresh browser seeded with malformed legacy JSON shows recovery error and retains original exact storage | PASS |
| Mobile dark theme / keyboard focus | 320px browser, dark context sheet, Enter/Escape restores trigger focus; existing six-width mobile/desktop touch/keyboard smoke | PASS |
| Auth/session/payment/backend network errors | App is local-first without sign-in, payment, or API backend | N/A |
| Native iOS keyboard/real safe-area, physical mobile devices, arbitrary OS crashes before save acknowledgement, device storage exhaustion at OS level | Not reproduced by Chromium/fault injection; manual follow-up needed | NOT TESTED |

## Proven regression

Before fix, importing a 145-character filename expanded the 320-pixel layout to 925px (`documentElement.clientWidth=320`, `scrollWidth=925`, `innerWidth=925`). The existing viewport-width comparison could conceal this mobile layout expansion. Both browser smoke tests now assert against actual root client and requested viewport widths. The hostile test failed on the unmodified CSS and passed after the sole product change: allow the editor header's text flex item to shrink and wrap. The approval checkbox then remained usable and the complete offline ZIP journey succeeded.

## Repeatable gate

The `studio` CI job runs existing unit tests, lint and production build, then both local-browser smoke scripts using the same pinned Playwright version as the root verify job. The browser server is closed even on failure; no production URL or credentials are involved. Run locally after `npm ci` and `npm run build`:

```sh
npx vite preview --host 127.0.0.1 --port 4175 --strictPort
# In a second terminal, with Python Playwright installed and Chromium available:
python -m playwright install chromium
python tests/mobile-ux-smoke.py
python tests/hostile-qa-smoke.py
```

`CHROMIUM_PATH` can point to an existing local Chromium executable. The hostile suite explicitly rejects non-loopback production URLs. Local execution used Chromium 158.0.8127.0. The newly added hosted browser gate has not yet run on GitHub.
