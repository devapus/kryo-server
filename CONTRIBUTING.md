# Contributing to Kyro

## Workflow

1. Work from a short-lived feature branch: `feature/m0-<package>`,
   `feature/m1-auth`, and so on. One pull request per work package.
2. Never push directly to `main` after the initial commit, and never
   force-push.
3. Before opening a PR, run the full local gate:
   ```bash
   pnpm format:check
   pnpm lint
   pnpm typecheck
   pnpm test
   pnpm --filter @kyro/api test:e2e
   pnpm build
   ```
4. CI runs the same gate on every PR (plus migration validation). A red CI
   blocks merge — fix the failure, do not skip or ignore it.
5. A database change is a schema change **and** a migration **and** a
   `docs/DATABASE.md` update, in the same PR. Never edit an applied
   migration; create a new one with `prisma migrate dev --name <change>`.
   Review the generated SQL line by line before committing it.

## Code rules

- TypeScript strict everywhere. No `any` without a justified local
  suppression that a reviewer can see.
- Business logic lives in services, not controllers. Controllers validate
  input, call a service, and return data.
- Every protected action checks authorisation server-side, including
  ownership, membership, participation and visibility rules. Never trust
  client-supplied authorisation claims.
- Cursor pagination for feeds and large collections (helpers in
  `apps/api/src/common/pagination/`). Default page size 20, maximum 100.
- Multi-record writes go through a transaction.
- No placeholder endpoints: an endpoint exists only with real business
  logic, persistence, permissions and error handling.
- No mock or static data presented as production functionality. Mocks are
  allowed only in isolated UI development and automated tests, and must be
  labelled as mocks.
- Comments explain _why_, and name sections clearly, the way a senior
  engineer writes them. Do not write vague comments such as
  "milestone 1 ..." or "phase 3 ...".

## Secrets and safety

- Never commit secrets, credentials, tokens or private keys. `.env` is
  git-ignored; `.env.example` contains placeholders only.
- Never log passwords, access tokens, refresh tokens or private message
  content.
- Never disable a security check to make a test pass.

## Decisions

Significant technical decisions are recorded as architecture decision
records in `docs/DECISIONS/` (see `docs/DECISIONS/README.md`). If a
decision has consequences for security, privacy, data integrity,
architecture or product identity, record it and raise it for approval
instead of deciding silently. If the specification is silent or
contradictory, record the gap and the interpretation chosen — do not
silently change the product specification.
