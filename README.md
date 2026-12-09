# Kyro — Backend

**Make something happen.**

Kyro is a participation-first social network where people connect, express
themselves, discover ideas and create things together. Its signature feature
is **Kyro Loops** — living collaborative experiences that evolve through
connected contributions (the **Weave** engine) — alongside a familiar social
feed, discovery, Spaces, inbox and identity.

This repository (`devapus/kryo-server`) holds the **backend only**: the
NestJS/Fastify API, the Prisma schema and migrations, backend infrastructure
(Docker Compose, backup scripts), shared packages that define the API
contract, backend docs and backend CI. The mobile app lives in a separate
repository (`devapus/kyro-mobile`, confirmed by the founder).
See
`docs/DECISIONS/ADR-002-monorepo-location.md` and
`docs/DECISIONS/ADR-008-shared-package-home.md`. Agent skills from the
original scaffold (`.claude/skills`, `.agents/skills`) are kept at the repo
root.

> Status: **M0 — product and engineering foundation, verified.** The API,
> database foundations, shared packages, CI and documentation are in place
> and verified against real PostgreSQL and Redis (see
> `docs/M0-VERIFICATION.md`). No product features (registration, posts,
> Loops) exist yet; those land in M1–M3. See `docs/ROADMAP.md`.

## Repository layout

```
kyro-server/
├── apps/
│   └── api/            # NestJS 12 + Fastify + TypeScript (modular monolith)
├── packages/
│   ├── types/          # Shared TypeScript types (wire contract)
│   ├── validation/     # Shared Zod schemas (client + server parity)
│   ├── contracts/      # API endpoint catalogue + drift check
│   └── config/         # Shared ESLint, Prettier, TypeScript base config
├── infrastructure/
│   ├── docker/         # docker-compose.yml — PostgreSQL 16 + Redis 7
│   └── database/       # Backup / restore scripts and runbook
├── docs/               # Product, architecture, API, database, decisions
└── .github/workflows/  # CI (backend jobs only)
```

## Stack

| Layer          | Technology                                                                                 |
| -------------- | ------------------------------------------------------------------------------------------ |
| Backend        | Node.js 24, NestJS 12, Fastify, TypeScript strict                                          |
| Database       | PostgreSQL 16 + Prisma 7                                                                   |
| Cache / queues | Redis 7, ioredis, BullMQ                                                                   |
| Media          | S3-compatible storage + CDN (provider decision pending — see `docs/DECISIONS/`)            |
| Tooling        | pnpm 12 workspaces, Turborepo, ESLint (flat), Prettier, Vitest + Supertest, GitHub Actions |

## Quickstart

```bash
# 1. Prerequisites: Node >= 22, pnpm 12
node --version
npm install -g pnpm@12

# 2. Clone and install
git clone https://github.com/devapus/kryo-server.git
cd kryo-server
cp .env.example .env        # fill in local values; never commit .env
pnpm install

# 3. Services (canonical path — requires Docker)
docker compose -f infrastructure/docker/docker-compose.yml up -d

#    Without Docker (verified path on the M0 build machine):
#    sudo apt-get install -y postgresql redis-server
#    sudo service postgresql start
#    redis-server /etc/redis/redis.conf --daemonize yes
#    (PostgreSQL/Redis installed via apt do not auto-start on this VM;
#    start them manually after a reboot or VM replacement.)

# 4. Database
pnpm --filter @kyro/api prisma:generate
pnpm --filter @kyro/api prisma:migrate   # prisma migrate dev
pnpm --filter @kyro/api prisma:seed      # development seed only

# 5. Run
pnpm dev                                   # API (development mode)
curl localhost:3000/health                 # {"data":{"status":"ok",...}}
curl localhost:3000/health/ready           # 200 when Postgres + Redis are up
```

## Checks

```bash
pnpm format:check    # Prettier
pnpm lint            # ESLint
pnpm typecheck       # TypeScript strict, all workspaces
pnpm test            # Vitest unit tests (API + shared packages)
pnpm --filter @kyro/api test:e2e   # Supertest integration tests (needs Postgres + Redis)
pnpm build           # Turbo build of every workspace
```

## API

- Base path: `/api/v1` (M0 exposes only the info endpoint; product endpoints land per milestone)
- Health: `GET /health` (liveness), `GET /health/ready` (readiness — 503 when a dependency is down)
- Docs: Swagger UI at `http://localhost:3000/docs`
- Every response uses the envelope `{ data, meta }` on success and
  `{ error: { code, message, details?, requestId } }` on failure. See `docs/API.md`.

## Documentation

- `docs/PRODUCT.md` / `docs/PRD.md` — what Kyro is and what it must do
- `docs/ARCHITECTURE.md` — module boundaries and dependency map
- `docs/DATABASE.md` — domain map, Prisma conventions, backup/restore
- `docs/API.md` — envelope, errors, pagination, endpoints
- `docs/LOOPS.md` / `docs/WEAVE.md` — the signature feature and its engine
- `docs/SECURITY.md` / `docs/MODERATION.md` — principles and pipeline
- `docs/DESIGN_SYSTEM.md` — tokens and component rules (tokens now live in the mobile repository; see the note at the top of that file)
- `docs/ROADMAP.md` — milestones M0–M5
- `docs/DECISIONS/` — architecture decision records (ADRs)

## Rules that govern this codebase

1. One milestone at a time; a feature is complete only with real business logic, persistence, permissions, error handling and tests.
2. No placeholder endpoints and no mock data presented as production functionality.
3. Business logic lives in services, not controllers. All input is validated.
4. Cursor pagination for feeds and large collections; no unbounded queries.
5. Loops are never simplified into posts-with-comments or a single JSON document.
6. Never commit secrets. Never log passwords, tokens or message content.
7. See `CONTRIBUTING.md` for the workflow.

## Licence

MIT — see `LICENSE`. (Licence decided by the founder 2026-12-08; see decision D-03 in the implementation plan.)
