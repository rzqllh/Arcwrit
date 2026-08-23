# Security Policy

Security issues in Rangkai should be reported privately.

Please do **not** open a public GitHub issue containing exploit details, credentials, user data, or steps that could expose another tenant.

## Reporting a Vulnerability

Send a private report to the repository owner through an available private contact channel on the project or GitHub profile.

Include:

- affected component
- reproduction steps
- expected vs actual behavior
- impact
- whether the issue requires authentication
- any relevant request/response samples with secrets removed

Do not include real API keys, Supabase tokens, Midtrans credentials, or user data.

## Security Model

Rangkai's security model relies on multiple boundaries rather than browser trust.

### Authentication and tenancy

- Supabase Auth provides user identity.
- Private API routes require authenticated user context.
- User-owned tables use Row-Level Security.
- Server-side stores additionally scope access by owner where appropriate.

### AI credentials

Rangkai supports Gemini BYOK.

Stored user keys are:

- encrypted server-side using AES-256-GCM
- bound to user/provider context
- never returned to the browser in plaintext after persistence
- never intended to appear in application logs

### Hosted usage

Hosted usage is accounted server-side.

The usage lifecycle supports reservation, commit, and release semantics so failed operations do not silently double-charge quota.

Client-supplied counters are not authoritative.

### Payments

Midtrans payment state is verified server-side.

Rangkai does not grant Pro access merely because the browser reports a successful checkout.

Relevant protections include:

- server-owned prices/products
- webhook signature verification
- normalized payment states
- duplicate/replay-safe processing
- idempotent entitlement grants

### Generated files

Build Pack exports and ZIP files are derived from canonical server-validated state.

Export code should reject unsafe filenames and path traversal attempts.

## Secrets

Production secrets belong in runtime secret stores such as Cloudflare Wrangler secrets.

Never commit:

- `SUPABASE_SERVICE_ROLE_KEY`
- Gemini API keys
- BYOK encryption secrets
- Midtrans server keys
- real `.env` / `.dev.vars` files
- session tokens
- database passwords

Public Supabase anon keys are still configuration values and should not be confused with service-role credentials.

## Supported Versions

Security fixes are currently targeted at the latest maintained `main` branch.

Older snapshots or forks may not receive fixes.

## Responsible Testing

Please avoid:

- destructive tests against production data
- brute-force traffic
- payment abuse
- attempts to access unrelated users' real data
- publishing vulnerabilities before a fix can be prepared

A minimal proof of concept using disposable accounts and test data is preferred.
