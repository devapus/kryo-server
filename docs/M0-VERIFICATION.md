# M0 Verification Record — 8 December 2026

M0 (product and engineering foundation) was verified end to end on the
morning of 8 December 2026, against a real PostgreSQL 16.16 and Redis
7.0.15. This record is evidence, not a claim: every line below was
observed in this run. Nothing has been pushed to GitHub; the remote
repository `devapus/kryo-server` is still empty.

## Environment

- Local checkout: `workspace/goals/kryo-work/files/kyro/`, commit `a879c2a`
  plus the fixes listed below (committed locally, not pushed).
- Node v24.22.1, pnpm 10.34.9 (reinstalled this morning — the VM had been
  replaced overnight, so PostgreSQL, Redis and pnpm were gone and were
  reinstalled from apt/npm before verification).
- PostgreSQL 16.16 and Redis 7.0.15 installed via apt and started manually
  (the VM's policy-rc.d blocks automatic service start). Database `kyro`,
  role `kyro`, both local-only.
- `.env` created from `.env.example` at the repo root and in `apps/api/`
  (both git-ignored). JWT secrets are generated local-only values.

## Fixes found and made during verification

These were defects in the M0 scaffold, found because verification ran
against real services instead of stopping at unit tests. No product
specification text was changed.

1. **Prisma engine download (background egress).** The Prisma CLI could
   not download its engine from `binaries.prisma.sh` from a background
   session (TLS disconnect; the CLI's own fetch is blocked there, while
   `curl` to the same host works). Workaround used: the schema engine
   was fetched with `curl` into the Prisma cache and its SHA-256 verified
   against the published checksum, then
   `PRISMA_SCHEMA_ENGINE_BINARY` pointed at the cached binary. A normal
   foreground session may download it directly; if it does, the env var
   is unnecessary. Record the outcome before relying on it.
2. **Prisma 7 driver adapter (M0 defect).** Prisma 7 requires a driver
   adapter; `new PrismaClient()` without one cannot connect. Added
   `@prisma/adapter-pg` 7.10.1 and wired it in `PrismaService` and in
   `prisma/seed.ts`, both reading `DATABASE_URL`. Also fixed the seed's
   import path (`./src/...` → `../src/...` from `prisma/`).
3. **Missing `@fastify/static` (M0 defect).** Swagger setup with Fastify
   needs it; the app booted, logged "successfully started", then exited
   with a `PackageLoader` error and no listener. Added
   `@fastify/static` ^10.1.10 (the version `@nestjs/platform-fastify`
   12.6.3 asks for). The API now listens and serves `/docs`.
4. **E2E bootstrap missing the request-id hook (test defect).** The
   health e2e test asserts the `X-Request-Id` header matches
   `meta.requestId`, but `test/test-app.ts` did not register the
   `onRequest` hook that `src/main.ts` registers. Added the same hook
   to the test bootstrap so e2e exercises production behaviour.
5. **Formatting.** `pnpm format:check` flagged four files
   (`apps/api/package.json`, `apps/api/tsconfig.test.json`,
   `packages/config/tsconfig.base.json`, `pnpm-lock.yaml`). Fixed with
   `prettier --write`; the two tsconfig files were minified single-line
   JSON and are now expanded. No content changed.

## Environment quirk (durable)

`pnpm` cannot write `pnpm-lock.yaml` on this workspace mount: every
lockfile write fails with `EPERM chown` (the mount forbids `chown`,
even for root; `/tmp` and `/dev/shm` allow it). Workaround used here:
regenerate the lockfile with `pnpm install --lockfile-only` in a
metadata-only copy on `/dev/shm` and copy the result back. The
regenerated lockfile resolved two transitive patch bumps
(`baseline-browser-mapping` 2.11.42 → 2.11.43, `form-data` 4.0.6 →
4.0.7); everything else is unchanged apart from the two new
dependencies. Do not run `pnpm add` in the workspace and expect the
lockfile to update — use the tmpfs route.

## Evidence

- `prisma generate`: Prisma Client 7.10.1 generated to
  `src/generated/prisma`.
- `prisma migrate dev --name m0-foundation`: migration
  `20261208071050_m0_foundation` created and applied; database in sync.
  13 tables: `_prisma_migrations`, `users`, `profiles`,
  `user_sessions`, `user_preferences`, `user_privacy_settings`,
  `interest_categories`, `user_interests`, `follows`, `follow_requests`,
  `blocks`, `mutes`, `audit_logs`.
- `prisma/seed.ts`: "Seeded 9 interest categories." Run twice; the
  second run changed nothing (still 9 rows). Admin account skipped
  (`SEED_DEVELOPMENT` is not true).
- Live boot: `GET /health` → 200 `{"status":"ok", ...}`;
  `GET /health/ready` → 200 with `database up` and `redis up`;
  `GET /api/v1` → 200. With Redis stopped: `/health/ready` → 503
  (`redis down`, `database up`) while `/health` stayed 200. Redis
  restarted afterwards; readiness returned to 200.
- `pnpm typecheck` (turbo): 2 successful (API, mobile).
- `pnpm lint` (turbo): 2 successful.
- `pnpm format:check`: all matched files use Prettier code style.
- `pnpm test` (turbo): API unit 19/19, mobile 25/25.
- `pnpm --filter @kyro/api test:e2e`: 7/7 (health 6, contracts 1).

## Still open

- Nothing pushed: the repo-scope decision (D-01, full monorepo in
  `kryo-server` vs backend-only) and the licence decision (D-03) are
  still awaiting Praise. No branch, no PR, no CI run yet — CI has never
  run because nothing has been pushed.
- The Prisma engine workaround in (1) above should be re-checked in a
  foreground session; if the CLI download works there, drop the env var.
- PostgreSQL and Redis are running in this VM only; a VM replacement
  removes them (as happened overnight) and they must be reinstalled and
  restarted. Docker Compose remains the documented canonical setup.

## Addendum — repository split, 8 December 2026 (backend-only)

Founder decision D-01 (ADR-002, Accepted 8 December 2026): `kryo-server`
is backend-only. The split was made and re-verified the same day, in
commit "Split: kryo-server becomes backend-only (D-01)" (local only,
not pushed).

**Removed:** `apps/mobile` (entire Expo app: routes, components, hooks,
services, tests, assets, config) and `packages/design-tokens`, deleted
with `git rm`. Untracked leftovers under those paths (`node_modules`,
an untracked `src/` remnant) were removed with `rm -rf`. The mobile
repository is built separately from a staged copy; nothing in this
repository depends on it.

**Changed:** root `package.json` description (backend-only); CI
(`.github/workflows/ci.yml`) — mobile typecheck step removed,
`EXPO_PUBLIC_API_URL` removed; `.env.example` — Expo variable removed
(the API's `CORS_ORIGINS` still lists `http://localhost:8081`, the
mobile dev server origin the API allows); `.gitignore` — mobile-only
entries removed; `README.md` rewritten as a backend-only quickstart;
`docs/ARCHITECTURE.md` — layout, §8 (mobile architecture replaced by a
pointer to the mobile repository), §9 shared packages, §10 CI;
`docs/ROADMAP.md` — M0 now records verification instead of the stale
blocked state, M3 notes mobile work happens in the mobile repository;
`docs/DECISIONS/` — ADR-008 added (shared-package home, Provisional),
ADR-002 status corrected to Accepted, ADR-004/ADR-005 marked as
belonging to the mobile repository from here on, ADR-001 noted;
`docs/DESIGN_SYSTEM.md` and `docs/API.md` §9 — notes that tokens and
the mobile client now live in the mobile repository; comment fixes in
`packages/types`, `packages/validation`, `apps/api/test/contracts.spec.ts`.
`pnpm-lock.yaml` regenerated on `/dev/shm` (same EPERM workaround as
above) and now contains zero references to `apps/mobile` or
`design-tokens`; a final repo-wide grep for `apps/mobile`,
`design-tokens` and `kyro-mobile` finds only intentional split
documentation (ADRs, README, ARCHITECTURE, ROADMAP, DESIGN_SYSTEM,
API.md notes).

**Re-verification (all run for real on 8 December 2026, after the
split):**

- `pnpm install --frozen-lockfile` after a clean `node_modules`
  removal: done in 9.2 s, no errors. (Lockfile regenerated first with
  `pnpm install --lockfile-only` in a metadata-only copy on `/dev/shm`,
  12.9 s, then copied back — the workspace-mount EPERM quirk still
  applies.)
- `pnpm format:check`: initially flagged 6 files touched by the split
  edits; fixed with `prettier --write`; final run: "All matched files
  use Prettier code style!"
- `pnpm lint`: 1 successful, 1 total (API only — the mobile lint task
  is gone with the app).
- `pnpm typecheck`: 1 successful, 1 total.
- `pnpm test`: API unit 19 passed / 19 (4 test files).
- `pnpm --filter @kyro/api test:e2e`: 7 passed / 7 (health 6,
  contracts 1).
- `pnpm build`: 1 successful, 1 total.
- `prisma migrate status` (with `DATABASE_URL` sourced from
  `apps/api/.env` and `PRISMA_SCHEMA_ENGINE_BINARY` pointing at the
  cached engine — the bare command fails with
  `PrismaConfigEnvError: Cannot resolve environment variable:
DATABASE_URL` when the shell has no `DATABASE_URL`): "1 migration
  found in prisma/migrations", "Database schema is up to date!"
  (migration `20261208071050_m0_foundation`).
- Live boot from `apps/api/dist/main.js`: `GET /health` → 200
  `{"data":{"status":"ok","service":"kyro-api","version":"0.1.0",...}}`;
  `GET /health/ready` → 200 (database up, redis up);
  `GET /api/v1` → 200. With Redis stopped: `/health/ready` → 503
  (`redis down`, `database up`) while `/health` stayed 200. Redis
  restarted; readiness returned to 200. API stopped afterwards; no
  server left running.

No split-caused failure was found; nothing was skipped. The mobile
25/25 unit result from the morning's verification is not re-claimed
here — the mobile app is verified standalone in its own repository.
