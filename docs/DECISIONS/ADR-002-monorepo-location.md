# ADR-002 — Repository scope: `kryo-server` is backend-only

**Status:** Accepted (decided by the founder, 8 December 2026)
**Date:** 8 December 2026 (decided; originally proposed 8 December 2026)
**Decides:** Implementation plan decision D-01 — repository scope.
**Supersedes:** The earlier recommendation in this file (full monorepo in `kryo-server`).

## Context

The remote repository `devapus/kryo-server` (personal GitHub account `devapus`) is public and empty: 0 commits, no files, created 2026-12-07. The specification's proposed layout is a directory layout (`kyro/`), not a repository name: `apps/mobile`, `apps/api`, `apps/admin` (future), `packages/`, `infrastructure/`, `docs/`. The question was whether `kryo-server` hosts the full monorepo or only the backend, with a second repository for mobile.

This decision determines the first push, the CI layout and every clone instruction. Nothing has been pushed yet.

## Decision

**`devapus/kryo-server` holds the backend only** — the NestJS/Fastify API, Prisma schema and migrations, backend infrastructure (Docker Compose, backup scripts), backend docs and backend CI. The mobile app lives in a second repository (provisional name `devapus/kyro-mobile`, to be confirmed by the founder before it is created on GitHub).

## Why this was chosen

The founder decided it directly on 8 December 2026 (answer to the D-01 options). The trade-off against the monorepo recommendation is accepted: each app's history stays separate, and the shared packages need an explicit home (see Consequences).

## Alternatives considered

- **Full monorepo in `kryo-server` (original recommendation):** one clone, one install, one CI pipeline, contracts/types/CI in sync by construction. Rejected by the founder's decision; the local M0 scaffold was built this way and must be split before the first push.
- **Rename the repository to `kyro`:** possible later without moving code. Not done now; a rename is a separate decision for the founder (see ADR-006).

## Consequences

- The local M0 scaffold must be split before anything is pushed: `apps/mobile` (and the mobile-only `packages/design-tokens`) move to the new `kyro-mobile` repository; `apps/api`, Prisma, `infrastructure/`, backend docs and backend CI stay in `kryo-server`.
- Shared packages (`packages/types`, `packages/validation`, `packages/contracts`) stay in `kryo-server` as the source of truth — the backend owns the API contracts. The mobile repository carries its own copies of the packages it needs, kept in sync by a drift-check script that fails CI when the copies differ from the backend source of truth. This is recorded as provisional in ADR-008: the long-term answer (published packages or a shared-packages repository) is revisited when the mobile repository is created on GitHub, and must not be decided silently.
- The backend must be re-verified standalone after the split (typecheck, lint, format, unit tests, e2e, migration status) before the first push. The mobile app must be verified standalone in its own repository (typecheck, lint, tests, Expo export).
- CI splits: `kryo-server` CI runs backend jobs only; `kyro-mobile` CI runs mobile jobs only. The cross-repo contract-drift check runs in the mobile repo against a pinned `kryo-server` reference.
- The first push to `kryo-server` is the backend only. No push happens until the founder approves it after the split is verified.
- Clone instructions change: two clones (`kryo-server`, `kyro-mobile`) instead of one; each has its own README quickstart.
