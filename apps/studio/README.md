# Arcwrit Studio

Phase 1 of the local-first Production V1 blueprint. The CLI at the repository root remains independent.

## Run

From this directory:

```sh
npm ci
npm run dev
npm run typecheck
npm run lint
npm test
npm run build
```

The Phase 1 application is a verification harness for the document lifecycle, interview, decisions, workspace CRUD, migration and export contracts. It uses a validated in-memory repository; use the project backup JSON to preserve work across reloads. IndexedDB, persistent multi-tab synchronization, URL routing and offline PWA support are scheduled for subsequent approved phases. Do not deploy this checkpoint as the production application.

See [the production blueprint](docs/production-v1-blueprint.md) and [Phase 1 verification](docs/phase-1-verification.md).
