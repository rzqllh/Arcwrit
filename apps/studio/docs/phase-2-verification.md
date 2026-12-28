# Arcwrit Studio — Phase 2 verification (28 December 2026)

Base: draft PR #10, exact head `d8fbcc6c44433ed3f2db74dda0f415d46725b4d9`.

## Scope
- Canonical project, document, interview question, decision, export and settings URL routes with History API navigation.
- Safe fallback for missing or foreign project/document paths; skipped documents remain accessible to resolve linked decisions, but cannot be exported. Retains selected workspace and previous interview context across navigation.
- Extracted feature pages for projects, checklist, documents, decisions, export and settings; shared shell and UI contracts. Interview uses route-controlled question navigation while its existing standalone mode remains compatible.
- No changes to domain approval, export rules, storage schemas, template catalog, CLI code or dependencies.
- In-memory workspace remains session-scoped. Reopening project-specific links across a fresh session requires Phase 3 IndexedDB persistence. PWA offline handling is also Phase 3.
- No new dashboard design applied; that is a separate visual study for owner review.

## Evidence
Baseline reproduced 50 Studio tests, 50 CLI tests, lint, typecheck and build. Five new UI routing regressions passed after implementation, including three issues found by independent review.
- Studio 55/55 tests, 11 files; typecheck/lint/build exit 0.
- CLI 50/50, npm pack dry-run 3,932 files, Studio excluded.
- Chromium 1440×900 and 390×844: actual history back/forward, in-session draft preservation, export lock, no page errors.
- No remote push, merge or deployment. Local candidate only.
