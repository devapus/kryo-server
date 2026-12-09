# Kyro — Roadmap

**Source:** specification Parts 24–25; implementation plan §2.1.
**Status:** 8 December 2026. M0 is partially implemented — see §1.

## 1. M0 — Product and engineering foundation

**Status: Verified 8 December 2026 — see `docs/M0-VERIFICATION.md` (including the repository-split addendum).**

What is implemented (code and documentation exist locally; not pushed to GitHub):

- Backend-only repository (pnpm workspaces + Turborepo) with `apps/api` and four shared packages (`packages/types`, `packages/validation`, `packages/contracts`, `packages/config`). Per the founder's decision of 8 December 2026 (ADR-002), `kryo-server` is backend-only: the Expo mobile skeleton and `packages/design-tokens` moved to a separate mobile repository (provisional name `devapus/kyro-mobile`, to be confirmed by the founder). The mobile repository is verified standalone there.
- NestJS 12 + Fastify API with configuration validation, response envelope, global exception filter, cursor pagination helpers, structured logging, Redis client, BullMQ queue skeleton (one `default` queue, one `ping` test job), and health endpoints.
- Prisma schema (Identity + Social Graph + AuditLog only) and a development seed script (nine interest categories; optional admin test account).
- Docker Compose (PostgreSQL 16 + Redis 7, localhost only) and backup/restore scripts.
- Shared packages: types, validation (Zod), contracts (endpoint catalogue + drift test), config. The mobile repository carries synced copies of `types`, `validation` and `contracts`, checked by a drift-check script in its CI (ADR-008).
- CI (GitHub Actions): format, lint, typecheck, unit tests, migration validation, integration tests, API build. Backend jobs only.
- Documentation: this set (Package F) plus README, CONTRIBUTING, `.env.example`, MIT licence (provisional — see ADR-003).

**Verification history:** the original M0 verification was blocked on the Prisma engine download (gate G4/G5); the block was resolved on 8 December 2026 by fetching the schema engine with `curl` into the Prisma cache (SHA-256 verified) and pointing `PRISMA_SCHEMA_ENGINE_BINARY` at it — see `docs/M0-VERIFICATION.md`. The repository split was re-verified the same day (clean install, lint + typecheck + format check, unit tests, e2e, migration status, live boot with the Redis-down readiness check); results are in the split addendum to that file.

**M0 acceptance criteria (spec Part 25) against this state:**

| Criterion                               | State                                                                                                                |
| --------------------------------------- | -------------------------------------------------------------------------------------------------------------------- |
| Applications build                      | Verified — `pnpm build` (Turbo) green, and `pnpm --filter @kyro/api build` green in CI and locally                   |
| Backend starts                          | Verified — boots against real PostgreSQL 16.16 and Redis 7.0.15                                                      |
| Database migrations run                 | Verified — migration `20261208071050_m0_foundation` applied; `prisma migrate status` clean                           |
| Health checks work                      | Verified — `/health` 200, `/health/ready` 200, `/api/v1` 200; readiness 503 with Redis down while liveness stays 200 |
| Tests run                               | Verified — API unit 19/19, API e2e 7/7 (mobile tests run in the mobile repository, 25/25 at M0 scaffold time)        |
| Linting and type checking pass          | Verified — `pnpm lint`, `pnpm typecheck`, `pnpm format:check` all clean                                              |
| Environment configuration is documented | Done — README quickstart, `.env.example`, `docs/`                                                                    |

**Known facts about the local verification environment:** Node v24.22.1, pnpm 10.34.9, NestJS 12.6.3, Fastify 5.12.8, Prisma 7.10.1, Vitest 5.1.2 + Supertest 7.1.4, ioredis 6.1.1, BullMQ 6.7.13, Zod 4.6.7, TypeScript 5.9.3, Turbo 2.11.14, PostgreSQL 16.16, Redis 7.0.15. Local verification used native apt-installed PostgreSQL/Redis (Docker not installed on the build machine); `docker-compose.yml` (Postgres 16 + Redis 7) is the documented canonical path and what CI uses. Expo SDK 58.1.1 (see ADR-004).

## 2. M1 — Identity and social foundation

**Status: Planned. Entry condition: M0 verified.**

Deliverables: registration, login, session management, profile creation and editing, follow graph, posts, media-upload foundation, feed, reactions, comments.

Acceptance criteria: users can register and authenticate securely; users can create and update profiles; users can follow accounts; users can publish and retrieve posts; feed permissions are enforced; core integration tests pass.

Decisions required before/during M1: D-05 username rules, D-06 auth methods, D-07 password hashing (Argon2id recommended), D-08 email provider, D-09 S3-compatible storage provider, D-15 categories as data (done — `InterestCategory` table), D-16 private-account model. Media limits and rate-limit numbers to be proposed for approval.

## 3. M2 — Weave engine

**Status: Planned. Entry condition: M1 verified.**

Deliverables: Loop domain, Strand domain, relationship model, branch creation, direct replies, cross-references, permissions, Loop lifecycle, graph retrieval, integrity constraints.

Acceptance criteria: Strands preserve attribution; invalid relationships are rejected; parent hierarchy cannot contain invalid cycles; concurrent writes do not corrupt structure; graph retrieval is bounded and paginated; critical integrity tests pass.

Decisions: D-11 WebSocket library (Socket.IO with Redis adapter is the specification's first suggestion; decision recorded at M2). See `docs/LOOPS.md` and `docs/WEAVE.md`.

## 4. M3 — Mobile experience

**Status: Planned. Entry condition: M2 API contracts frozen.** The mobile deliverables below are built in the mobile repository (`devapus/kyro-mobile`, provisional name) against this repository's API contracts; the API-side work for M3 (endpoints, real-time gateway) is built here.

Deliverables: onboarding, Home, Discover, Create, Profile, Loop views, Inbox foundation, notifications, settings, dark and light themes.

Acceptance criteria: core flows work on supported iOS and Android devices; UI is consistent; loading, empty and error states exist; lower-end Android performance is tested; accessibility checks are completed.

Release 3 content (private and group messaging, Spaces, voice notes, video posts, remix, merge, Loop resolution UX, advanced discovery) is built in the M3 timeframe; see the specification Part 24. Inbox itself is Release 3.

## 5. M4 — Private beta

**Status: Planned. Entry condition: M3 verified.**

Deliverables: internal test builds, invited testers, feedback collection, crash reporting, moderation workflows, performance optimisation, security review, backup and recovery verification.

Acceptance criteria: critical user journeys pass; no unresolved critical security issues; no known data-integrity failures; crash and performance targets measured; moderation and reporting workflows function.

Decisions: D-10 production hosting (deferred to M4 as the specification directs). Security and moderation policy to be completed before M4 (see `docs/SECURITY.md` and `docs/MODERATION.md`).

## 6. M5 — Public launch

**Status: Planned. Entry condition: M4 verified.**

Deliverables: production infrastructure, store-ready Android and iOS builds, terms and privacy documents, support process, community standards, monitoring, incident response, launch communications, operational readiness review.

Acceptance criterion: Part 30 final acceptance criteria met (see `docs/PRD.md` §15).

## 7. Release strategy (spec Part 24)

- **Release 1 — Social Foundation:** registration, authentication, profiles, following, text posts, image posts, Home feed, reactions, comments, basic search, notifications, blocking, reporting.
- **Release 2 — Kyro Loops:** Loop creation, lifecycle, text and image Strands, video Strands when media infrastructure is ready, direct replies, branching, Weave relationships, Conversation View, initial Weave View, Loop discovery, subscriptions, attribution, Loop permissions, moderation.
- **Release 3 — Social Ecosystem:** private messaging, group messaging, Spaces, voice notes, video posts, remix, merge, Loop resolution, advanced discovery.
- **Release 4 — Growth and Intelligence:** advanced recommendations, creator analytics, Kyro Passport, live experiences, premium creator tools, developer API, localisation.

**Launch rule:** Releases 1 and 2 are one coherent public launch programme. The social foundation may be built first internally, but Kyro is not publicly launched as a Loops-powered network without Loops. No public launch work is scheduled before M2 is verified.

## 8. Open decisions and contradictions

All open decisions (D-01–D-17) and the specification's contradictions/gaps/risks are listed in the implementation plan §8. The ADRs in `docs/DECISIONS/` record the M0 decisions; the rest await the founder.
