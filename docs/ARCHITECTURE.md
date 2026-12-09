# Kyro — Architecture

**Source:** specification Parts 12–13, 16, 26; implementation plan §5–§7.
**Status:** M0. This document describes the architecture as built in M0 and the module boundaries that later milestones must follow. Anything marked **Planned** does not exist yet.

## 1. Shape: modular monolith

Kyro is a modular monolith. The backend begins as a single NestJS application organised by business domain. The specification forbids premature microservices, Kubernetes, Kafka, a graph database, Elasticsearch, machine-learning recommendation clusters and blockchain infrastructure. Additional infrastructure is adopted only when workload, reliability or product requirements justify it.

This repository (`devapus/kryo-server`) is backend-only (ADR-002, founder decision 8 December 2026). The mobile app lives in a separate repository (provisional name `devapus/kyro-mobile`); its architecture is documented there, not here.

```
kryo-server/
├── apps/
│   └── api/            # NestJS 12 + Fastify + TypeScript (modular monolith)
├── packages/
│   ├── types/          # Shared TypeScript types (wire contract)
│   ├── validation/     # Shared Zod schemas (client + server parity)
│   ├── contracts/      # API endpoint catalogue + drift check
│   └── config/         # Shared ESLint, Prettier, TypeScript base config
├── infrastructure/
│   ├── docker/         # docker-compose.yml — PostgreSQL 16 + Redis 7
│   └── database/       # Backup / restore scripts
├── docs/
└── .github/workflows/  # CI (backend jobs only)
```

## 2. Backend stack (as built)

| Layer                   | Technology                               | Version                       |
| ----------------------- | ---------------------------------------- | ----------------------------- |
| Runtime                 | Node.js                                  | v24.22.1                      |
| Framework               | NestJS                                   | 12.6.3                        |
| HTTP adapter            | Fastify                                  | 5.12.8                        |
| Language                | TypeScript (strict)                      | 5.9.3                         |
| Database                | PostgreSQL 16 + Prisma                   | Prisma 7.10.1                 |
| Cache / ephemeral state | Redis 7, ioredis                         | ioredis 6.1.1                 |
| Background jobs         | BullMQ                                   | 6.7.13                        |
| Validation              | Zod (config, pagination, shared schemas) | 4.6.7                         |
| Tests                   | Vitest + Supertest                       | Vitest 5.1.2, Supertest 7.1.4 |
| Tooling                 | pnpm workspaces, Turborepo               | pnpm 10.34.9, Turbo 2.11.14   |
| Logging                 | pino (structured JSON)                   | —                             |
| API docs                | OpenAPI / Swagger at `/docs`             | —                             |

## 3. Backend module map

### 3.1 Dependency direction (the rule)

A module may only import modules below it, or beside it via a declared interface — never above it, and never in a cycle. The shared kernel at the bottom imports no domain module. The lint rule enforcing this (`eslint-plugin-boundaries`-style) is planned for M1, when the first cross-module import lands; M0 records the map.

```
                    ┌─────────────────────┐
                    │   HTTP / WS entry   │
                    │  AppModule, main.ts │
                    └──────────┬──────────┘
                               │
        ┌──────────────────────┼──────────────────────┐
        ▼                      ▼                      ▼
  ┌───────────┐         ┌───────────┐         ┌──────────────┐
  │  Auth     │         │  Users    │         │  Discovery   │
  │  (M1)     │         │  Profiles │         │  (M1 search, │
  │           │         │  (M1)     │         │   M3 full)   │
  └─────┬─────┘         └─────┬─────┘         └──────┬───────┘
        │                     │                      │
        ▼                     ▼                      ▼
  ┌───────────┐         ┌───────────┐         ┌──────────────┐
  │  Social   │◄────────│  Posts    │         │  Loops       │
  │  Graph    │  follow │  (M1)     │         │  (M2)        │
  │  (M1)     │  checks │           │         │  lifecycle + │
  └─────┬─────┘         └─────┬─────┘         │  policy      │
        │                     │               └──────┬───────┘
        │                     │                      │ owns policy
        │                     ▼                      ▼
        │               ┌───────────┐         ┌──────────────┐
        │               │  Media    │         │  Weave       │
        │               │  (M1 fdn,│         │  (M2)        │
        │               │   M3 full)│         │  strands +    │
        │               └─────┬─────┘         │  edges       │
        │                     │               └──────┬───────┘
        │                     │                      │
        ▼                     ▼                      ▼
  ┌───────────┐         ┌───────────┐         ┌──────────────┐
  │  Spaces   │         │ Messaging │         │ Notifications│
  │  (M3)     │         │  (M3)     │         │  (M1 basic,  │
  │           │         │           │         │   M3 full)   │
  └─────┬─────┘         └─────┬─────┘         └──────┬───────┘
        │                     │                      │
        └──────────┬──────────┴──────────┬───────────┘
                   ▼                     ▼
            ┌─────────────┐       ┌─────────────┐
            │ Moderation  │       │ Analytics   │
            │ (M1 report, │       │ (M3+,      │
            │  M4 workflow)│       │  rollups)   │
            └──────┬──────┘       └──────┬──────┘
                   │                     │
                   └──────────┬──────────┘
                              ▼
                    ┌───────────────────┐
                    │  Shared kernel    │
                    │  (no domain deps) │
                    │  Config · Prisma  │
                    │  Redis · Queues   │
                    │  Health · Common  │
                    │  (errors, envelope│
                    │   pagination, auth│
                    │   guards, logging)│
                    └───────────────────┘
```

### 3.2 Module contracts

| Module                                                           | Owns (writes)                                                              | May read                                                                                                  | Must never import                                                |
| ---------------------------------------------------------------- | -------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------- |
| `Common` / `Config` / `Database` / `Cache` / `Queues` / `Health` | Infrastructure only                                                        | Nothing domain-specific                                                                                   | Any domain module                                                |
| `Auth` (M1)                                                      | Sessions, refresh tokens, password reset, email verification               | `Users` (read-only user lookup by email/id)                                                               | Posts, Loops, Messaging                                          |
| `Users` / `Profiles` (M1)                                        | User, Profile, preferences, privacy settings                               | `SocialGraph` (counts only, via read model)                                                               | Loops, Weave, Messaging internals                                |
| `SocialGraph` (M1)                                               | Follow, FollowRequest, Block, Mute                                         | `Users` (existence)                                                                                       | Posts, Loops                                                     |
| `Posts` (M1)                                                     | Post, comments, reactions, bookmarks, reposts                              | `SocialGraph` (visibility: follower? blocked?), `Media` (asset references), `Users`                       | Loops, Weave                                                     |
| `Media` (M1/M3)                                                  | MediaAsset, variants, processing jobs, access policy                       | `Users` (ownership)                                                                                       | Posts, Loops (they reference media; media never references them) |
| `Loops` (M2)                                                     | Loop lifecycle, participation policy, subscriptions, invitations, outcomes | `SocialGraph` (permission checks), `Users`, `Weave` (read-only structural queries for permission context) | `Weave` writes — Loop policy never mutates edges directly        |
| `Weave` (M2)                                                     | Strand and StrandEdge integrity, branch retrieval                          | `Loops` (Loop existence/status — read-only), `Users`                                                      | Loop lifecycle transitions                                       |
| `Spaces` (M3)                                                    | Space, members, roles, rules                                               | `SocialGraph`, `Users`, `Loops` (community Loops — read-only)                                             | Messaging internals                                              |
| `Messaging` (M3)                                                 | Conversations, messages, read state, requests                              | `SocialGraph` (blocks, message permission), `Users`, `Media`                                              | Loops, Spaces internals                                          |
| `Discovery` (M1/M3)                                              | Nothing (read-only ranking service)                                        | `Posts`, `Loops`, `Spaces`, `Users`, `SocialGraph` (all read-only)                                        | Any module's write service                                       |
| `Notifications` (M1/M3)                                          | Notification, preferences, delivery records                                | Event payloads from any module (via domain events, not imports)                                           | Domain write services                                            |
| `Moderation` (M1/M4)                                             | Report, action, appeal, restriction, audit                                 | Any entity (read-only, by type + id)                                                                      | Domain write services                                            |
| `Analytics` (M3+)                                                | EventRecord, aggregates                                                    | Event stream (read-only)                                                                                  | Any write service                                                |

### 3.3 The Loops/Weave boundary (the most important boundary in the system)

- `Loops` decides **whether** a user may participate, whether a Loop is active, paused, resolved or archived, and what the outcome is.
- `Weave` decides **how** contributions connect: parent validity, same-Loop hierarchy, cycle rejection, cross-reference separation, bounded retrieval.
- Neither module imports the other's write service. They share only the Loop id/status read and the Strand id/existence read. A change that touches both (for example resolving a Loop that also records an Outcome Strand) is a transaction coordinated by an application service in `Loops` that calls `Weave`'s public command interface, with the transaction boundary documented in the code.

### 3.4 Cross-module communication

- **Synchronous reads** (for example "is A following B?") go through a narrow, exported read interface on the owning module — never through its repository directly.
- **Side effects** (for example "a Strand was created → notify subscribers") go through domain events (`EventEmitter2` in-process in M0–M3; a durable outbox table is added before any multi-instance deployment) — never by importing another module's write service.
- **WebSocket gateway** (`RealtimeModule`, M3, planned) authenticates sockets, authorises room membership via the owning module's read interface, and publishes events it receives from domain events. It owns no business rules.
- **Background jobs** (BullMQ) are owned by the module that defines the work (`Media` owns transcoding jobs, `Notifications` owns delivery jobs); the queue infrastructure lives in the shared kernel.

## 4. What M0 actually built

`apps/api/src/` contains, as built:

- `main.ts` — boot order: validate configuration first (fail fast); Fastify adapter with a request-id hook echoing `X-Request-Id`; CORS from the allow-list (never a wildcard); global `ValidationPipe` (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`); global exception filter and response-envelope interceptor; Swagger at `/docs`; listen on `PORT` (default 3000).
- `app.module.ts` — composition root wiring the shared kernel only: `ConfigModule`, `DatabaseModule`, `RedisModule`, `QueueModule`, `HealthModule`. No domain module exists yet.
- `config/app.config.ts` — Zod-validated environment (`NODE_ENV`, `PORT`, `DATABASE_URL` required and must be a PostgreSQL connection string, `REDIS_URL`, `CORS_ORIGINS` allow-list with wildcard rejected, `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` — placeholder values refused in production, `SEED_DEVELOPMENT`).
- `database/prisma.service.ts` + `database.module.ts` — Prisma client (generated into `apps/api/src/generated/prisma`; **not yet generated — see the blocker in `docs/ROADMAP.md`**).
- `redis/redis.service.ts` — one shared ioredis client (`lazyConnect`, `maxRetriesPerRequest: 3`); `ping()` returns `PONG` or throws. PostgreSQL remains the only durable store; nothing in Redis is treated as a source of truth.
- `queue/queue.service.ts` — BullMQ: one queue (`default`), one worker, one test job type (`ping`) returning `{ pong: true, processedAt }`. Default job options: 3 attempts, exponential backoff from 1 s, keep 100 completed / 100 failed. Three dedicated Redis connections (queue, worker, events) with `maxRetriesPerRequest: null`. No M0 code path enqueues a job on its own; the e2e test enqueues a `ping` job and waits for it. Idempotency: the enqueue key becomes the BullMQ job id, so enqueueing twice with the same key creates one job.
- `health/` — liveness and readiness probes (see `docs/API.md`).
- `common/envelope/` — success/failure envelope builders and the interceptor that wraps every controller result; `errorCodeForStatus` maps HTTP status to the public error code.
- `common/filters/http-exception.filter.ts` — global exception filter. Readiness failure returns the readiness payload as a success-shaped body with HTTP 503. Validation failures expose per-field `details`. Non-HTTP exceptions become `INTERNAL_ERROR` with a generic message; internal detail is never leaked to the client.
- `common/pagination/cursor-pagination.ts` — cursor pagination helpers (see `docs/API.md`).
- `common/logging/logger.ts` — structured JSON logging (pino).

## 5. Request flow (M0)

```
Client
  → Fastify (request id assigned, X-Request-Id echoed)
  → CORS allow-list check
  → Global ValidationPipe (DTO validation, unknown fields rejected)
  → Controller (thin: validate input, call a service, return data)
  → Service (business logic; Prisma via PrismaService; Redis via RedisService)
  → EnvelopeInterceptor wraps the result: { data, meta: { requestId, page? } }
  → Client
```

On error, the global exception filter produces `{ error: { code, message, details?, requestId } }` with the matching HTTP status. Business logic lives in services, not controllers. All input is validated. Multi-record writes use transactions.

## 6. Data flow

- **PostgreSQL 16** is the primary system of record and the only durable store. Prisma is the ORM; raw SQL is used where measurably necessary for complex queries or performance. See `docs/DATABASE.md`.
- **Redis 7** holds caching, rate limiting, presence, typing indicators, temporary real-time state, WebSocket coordination and background-queue support. Cache invalidation and expiry must be deliberately designed; PostgreSQL remains authoritative.
- **BullMQ + Redis** runs background jobs (media processing, thumbnail generation, notification delivery, email delivery, cleanup, feed-related asynchronous work, analytics aggregation, moderation processing where applicable). Jobs support retries, backoff, idempotency and failure handling. Expensive media or notification work is never executed inside an ordinary request-response handler.
- **S3-compatible object storage + CDN** is the media target (spec §12.7). Provider decision is deferred to M1 (decision D-09). No media code exists in M0. Binaries are never stored in PostgreSQL.

## 7. Real-time (planned — M3)

WebSockets via a NestJS gateway, using Socket.IO or a compatible implementation after documenting the protocol choice (decision D-11, deferred to M2). The choice is recorded in `docs/DECISIONS/ADR-007-deferrals.md`; Socket.IO with the Redis adapter is the specification's first suggestion, not a decision already taken.

Planned real-time domains: messaging, notifications, typing indicators, presence, Loop activity. Proposed event names are in the specification Part 16 (`message:send`, `message:created`, `message:delivered`, `message:read`, `message:reaction`, `message:deleted`; `presence:online/offline/update`; `typing:start/stop`; `notification:new/read`; `loop:strand_created/strand_updated/strand_removed/participant_joined/resolved/activity`). The final event catalogue must be documented in `docs/API.md` when the gateway lands.

Rules that already apply: authenticate the socket; authorise room membership; validate payloads; rate-limit event submission; prevent unauthorised room subscriptions and impersonation; use server-generated identifiers; handle reconnects and duplicate delivery; provide durable recovery for important events. Redis coordinates delivery across multiple backend instances. A WebSocket send is never proof of durable storage — the REST write to PostgreSQL is the source of truth, and the socket event follows it.

No WebSocket gateway exists in M0.

## 8. Mobile app (separate repository)

The mobile app (React Native + Expo) lives in a separate repository (provisional name `devapus/kyro-mobile`, to be confirmed by the founder) — see ADR-002. Its architecture, stack, navigation structure, state rules, styling and performance budgets are documented in that repository, not here. The M0 mobile skeleton (tab navigation, theme system, typed API client, health check) moved with it at the split on 8 December 2026.

What this repository still owes the mobile app: the shared packages (`packages/types`, `packages/validation`, `packages/contracts`) are the source of truth here and are synced to the mobile repository as copies, checked by a drift-check script that runs in the mobile repository's CI (ADR-008). The API must never break a published contract without a coordinated mobile update.

## 9. Shared packages

- `packages/types` — branded IDs (`UserId`, `LoopId`, `StrandId`, `PostId`, `SpaceId`, `ConversationId`, `MessageId`), `ErrorCode`, envelope types, pagination types, health types.
- `packages/validation` — Zod schemas shared by client and server (username, email, password, display name, bio, pagination query, registration payload). The same schema must pass/fail identically in both apps; parity is tested, not assumed.
- `packages/contracts` — the endpoint catalogue (`ENDPOINTS` for implemented endpoints; `PLANNED_ENDPOINTS` for reference only). A test in `apps/api/test/contracts.spec.ts` fails if the live Swagger document and the catalogue drift apart. The mobile repository carries a synced copy of this package (ADR-008).
- `packages/config` — shared ESLint flat config, Prettier config, TypeScript base config (`strict: true`). Backend-only; the mobile repository has its own config.

## 10. Environments and CI

- Environments: local, development, staging, production. Never use production secrets or data in local development.
- Local services: Docker Compose is the canonical path (PostgreSQL 16 + Redis 7, localhost only). The M0 build machine had no Docker, so verification used native apt-installed PostgreSQL 16.16 and Redis 7.0.15; Compose remains canonical and is what CI uses.
- CI (`.github/workflows/ci.yml`): on every pull request and push to `main` — install (`pnpm install --frozen-lockfile`) → format check → lint → typecheck → unit tests → migration validation (`prisma migrate diff` against a Postgres service container + `migrate deploy` on a scratch database) → API integration tests → API build. Backend jobs only; the mobile repository runs its own CI. A red CI blocks merge. CI uses Postgres 16 and Redis 7 service containers.
- Deployment: managed or container-based platform; the exact production hosting provider is selected after evaluating cost, availability, regional latency, database reliability, storage, CDN, scaling and operational complexity (decision D-10, deferred to M4). No infrastructure-provider assumptions are hardcoded into the domain architecture.
- Observability: structured logs, error monitoring, performance metrics, API latency monitoring, database monitoring, queue monitoring, WebSocket connection monitoring, health checks, operational alerts. Never log passwords, access tokens, refresh tokens or private message content.
