# Kyro — Database

**Source:** specification Part 14; implementation plan §4.
**Status:** M0. The schema file is `apps/api/prisma/schema.prisma`. **No migration has run.** The Prisma client has not been generated — see the blocker in `docs/ROADMAP.md`. Nothing in this document claims a migration ran, a seed ran, or a restore test executed.

## 1. Scope: what M0 creates

M0 creates the **Identity, Social Graph, and Trust/Audit foundations only**:

| Domain                              | Models in the schema                                                                                         |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------------ |
| Identity                            | `User`, `Profile`, `UserSession`, `UserPreference`, `InterestCategory`, `UserInterest`, `UserPrivacySetting` |
| Social graph                        | `Follow`, `FollowRequest`, `Block`, `Mute`                                                                   |
| Trust and safety (audit foundation) | `AuditLog`                                                                                                   |

The following domains are defined in the plan's domain map (§4.3–§4.10) but their tables are **not** in the schema yet; their migrations land with their milestones, each milestone adding its own migration:

| Domain                  | Milestone                  | Models (planned)                                                                                                                               |
| ----------------------- | -------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------- |
| Posts                   | M1                         | `Post`, `PostMedia`, `PostReaction`, `PostComment`, `CommentReaction`, `PostBookmark`, `PostRepost`                                            |
| Media                   | M1 (foundation), M3 (full) | `MediaAsset`, `MediaVariant`, `MediaProcessingJob`, `MediaAccessPolicy`                                                                        |
| Loops and Weave         | M2                         | `Loop`, `Strand`, `StrandEdge`, `LoopParticipant`, `LoopSubscription`, `LoopReaction`, `LoopOutcome`, `LoopInvitation`, `LoopModerationRecord` |
| Spaces                  | M3                         | `Space`, `SpaceMember`, `SpaceInvitation`, `SpaceRule`, `SpaceAnnouncement`                                                                    |
| Messaging               | M3                         | `Conversation`, `ConversationParticipant`, `Message`, `MessageAttachment`, `MessageReaction`, `MessageReadState`, `MessageRequest`             |
| Notifications           | M1 (basic), M3 (full)      | `Notification`, `NotificationPreference`, `NotificationDelivery`                                                                               |
| Trust and safety (rest) | M1 (report), M4 (workflow) | `Report`, `ModerationAction`, `ModerationAppeal`, `UserRestriction`                                                                            |
| Analytics               | M3+                        | `EventRecord`, `UserActivityAggregate`, `LoopActivityAggregate`, `CreatorAnalyticsAggregate`                                                   |

Creating tables with no code behind them would violate the no-placeholder rule, so the schema is organised by domain and grows mechanically, one domain per milestone. A milestone may not silently change a table defined in the domain map without an ADR.

## 2. Conventions

Every model follows the specification's data modelling rules (Part 14.11) and the plan (§4):

- `id String @id @default(uuid())` — UUID primary keys.
- `createdAt DateTime @default(now())`, `updatedAt DateTime @updatedAt` where applicable. UTC everywhere.
- Foreign keys enforced; explicit indexes on every foreign key and every filtered/ordered column.
- Cursor pagination via `(createdAt, id)`; no unbounded relation loading; no `SELECT *` equivalents without `take` + cursor. Default page size 20, maximum 100.
- Soft delete only where justified (`Post`, `Strand`, `Comment`, `User` via `deletedAt`); everything else is hard delete or an explicit status transition.
- Every multi-row write in one transaction (`prisma.$transaction`).
- No N+1 query patterns; indexes reviewed per milestone against real query plans (`EXPLAIN ANALYZE` on the feed and Weave queries in M1/M2).
- JSONB only for genuinely flexible metadata, never as a replacement for relational domain modelling. Never store an entire Loop, feed or social graph as a single JSON document.
- Never store secrets or sensitive authentication material as ordinary profile data. Password hashes are Argon2id (decision D-07); refresh tokens are stored hashed, never in plaintext.
- Emails and usernames are stored lowercased by the Auth/Users services (M1); the unique indexes therefore enforce case-insensitive uniqueness without a `citext` extension.

Prisma configuration: Prisma 7. The datasource URL lives in `apps/api/prisma.config.ts` (read from `DATABASE_URL` in the environment), not in `schema.prisma`, so no credential is committed. The generated client output is `apps/api/src/generated/prisma`. Migrations live under `apps/api/prisma/migrations/` — the directory currently exists but is empty, because no migration has run.

## 3. Identity

### 3.1 `User` (`users`)

| Field                      | Type / constraint                                                                                                                                                                                                                                           |
| -------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `email`                    | `String @unique` — stored lowercased                                                                                                                                                                                                                        |
| `passwordHash`             | `String` — Argon2id hash; never plaintext or reversible                                                                                                                                                                                                     |
| `emailVerifiedAt`          | `DateTime?`                                                                                                                                                                                                                                                 |
| `phone`, `phoneVerifiedAt` | `String?`, `DateTime?`                                                                                                                                                                                                                                      |
| `status`                   | `UserStatus` (`ACTIVE`, `SUSPENDED`, `DELETED`), default `ACTIVE`; indexed                                                                                                                                                                                  |
| `role`                     | `UserRole` (`USER`, `MODERATOR`, `ADMIN`), default `USER` — for strict role-based authorisation on admin endpoints (spec §15.10). M1 defines how roles are assigned: only by an existing admin, via a documented procedure. No user is an admin by default. |
| `deletedAt`                | `DateTime?` — soft delete                                                                                                                                                                                                                                   |

Relations: one `Profile`, many `UserSession`s, one `UserPreference`, many `UserInterest`s, one `UserPrivacySetting`, audit-log entries, and the social-graph relations below.

### 3.2 `Profile` (`profiles`)

`userId` unique (FK → User, cascade delete). `username` unique, indexed, stored lowercased; rules live in `packages/validation` (decision D-05, provisional — see §9). `displayName`, optional `bio`, `avatarMediaId` (a `String?` placeholder; the foreign key to `MediaAsset` lands with the Media domain in M1), optional `location` and `website`, `visibility` (`ProfileVisibility`: `PUBLIC`, `FOLLOWERS`, `PRIVATE`, default `PUBLIC`).

### 3.3 `UserSession` (`user_sessions`)

`userId` (FK, cascade delete), `refreshTokenHash` (hashed, never plaintext; rotation and revocation land with the Auth module in M1), optional `deviceLabel`, `ipAddress`, `userAgent`, `expiresAt`, `revokedAt?`. Index on `(userId, expiresAt)`.

### 3.4 `UserPreference` (`user_preferences`)

`userId` unique (FK, cascade delete). `locale` (default `"en"`), `timezone` (default `"UTC"`), `theme` (`ThemePreference`: `SYSTEM`, `DARK`, `LIGHT`, default `SYSTEM`), `reducedMotion` (default `false`).

### 3.5 `InterestCategory` and `UserInterest`

Categories are **data, not hardcoded enums** (spec §2.3, decision D-15). `InterestCategory` (`interest_categories`): `slug` unique, `name`, `isActive` (default `true`), `sortOrder`. `UserInterest` (`user_interests`): `userId` (FK, cascade delete), `categoryId` (FK, restrict delete), `weight` (default `1`); unique `(userId, categoryId)`; index on `categoryId`. The nine initial categories are seeded by `prisma/seed.ts` (see §8).

### 3.6 `UserPrivacySetting` (`user_privacy_settings`)

`userId` unique (FK, cascade delete). `messagePermission` (`MessagePermission`: `EVERYONE`, `FOLLOWING`, `NONE`, default `EVERYONE`), `allowFollowRequests` (default `true`), `showOnlineStatus` (default `true`).

## 4. Social graph

### 4.1 `Follow` (`follows`)

`followerId` and `followingId` (both FK → User, cascade delete). Unique `(followerId, followingId)`; indexes on both directions. Self-follow is rejected at the service layer (M1) and by the check constraint added in the migration; a row can never reference itself.

### 4.2 `FollowRequest` (`follow_requests`)

`requesterId`, `targetId` (both FK → User, cascade delete), `status` (`FollowRequestStatus`: `PENDING`, `ACCEPTED`, `DECLINED`, default `PENDING`). Unique `(requesterId, targetId)`; index on `(targetId, status)`.

### 4.3 `Block` (`blocks`) and `Mute` (`mutes`)

Both: two user FKs (cascade delete), unique pair, index on the second id. Blocks are enforced in every read path (feed, search, Loops, messaging).

## 5. Trust and safety — audit foundation

### 5.1 `AuditLog` (`audit_logs`)

Append-only: `actorId?` (FK → User, set null on delete), `action`, `entityType`, `entityId`, `metadata` (`Json?` — genuinely flexible metadata only; never secrets or message content), `createdAt`. Indexes on `(actorId, createdAt)`, `(entityType, entityId)` and `(createdAt)`. Rows are never updated or deleted by application code. Reports, moderation actions, appeals and user restrictions land with the Moderation domain in M1/M4.

## 6. Planned domain map (contract for M1–M3 migrations)

This section restates plan §4.3–§4.10. These tables do not exist yet.

### 6.1 Posts (M1)

`Post` (`authorId`, `body`, `visibility` `PUBLIC`/`FOLLOWERS`/`PRIVATE`, `categoryId?`, `deletedAt?`; index `(authorId, createdAt)`; full-text search index on `body` via a PostgreSQL `tsvector` generated column — no Elasticsearch). `PostMedia` (`postId`, `mediaAssetId`, `position`; unique `(postId, position)`). `PostReaction` (types `LIKE`, `LOVE`, `INSIGHTFUL`, `SUPPORT` — final set confirmed in the M1 UX pass; unique `(postId, userId, type)`). `PostComment` (`postId`, `authorId`, `parentId?` self-FK, one level of reply nesting in M1; deeper threading is a Loop concern; `body`, `deletedAt?`; index `(postId, createdAt)`). `CommentReaction`, `PostBookmark`, `PostRepost` (one repost per user per post; quote = repost + commentary).

### 6.2 Media (M1 foundation, M3 full)

`MediaAsset` (`ownerId`, `storageKey`, `mimeType`, `byteSize`, `status` `PENDING`/`PROCESSING`/`READY`/`FAILED`, `accessPolicyId`, optional `width`/`height`/`durationMs`). Binaries are never stored in PostgreSQL; `storageKey` only. MIME is verified from content, not extension (M1). `MediaVariant` (`THUMBNAIL`, `DISPLAY`, `ORIGINAL`; unique `(assetId, variant)`). `MediaProcessingJob` (BullMQ job id, status, attempts, last error; idempotency key = `assetId + variant`). `MediaAccessPolicy` (visibility `PUBLIC`/`AUTHENTICATED`/`PRIVATE`, small allow-lists only; private media must never be reachable via a predictable public URL — signed URLs only, M1).

### 6.3 Loops and Weave (M2)

See `docs/LOOPS.md` and `docs/WEAVE.md`. `Loop` (creator, title, prompt, type `QUESTION`/`DISCUSSION`/`CHALLENGE`/`CREATIVE_PROJECT`/`POLL`/`PROPOSAL`/`PERSONAL_EXPERIENCE`/`MEDIA_DISCUSSION`, category, status `DRAFT`/`ACTIVE`/`PAUSED`/`RESOLVED`/`ARCHIVED`/`RESTRICTED`, participation `ANYONE`/`FOLLOWERS`/`INVITED`/`APPROVAL_REQUIRED`, visibility, cover media, guidelines, `closesAt?`, `resolvedAt?`; lifecycle state is separate from participation permission). `Strand` (loop, author, type `TEXT`/`IMAGE`/`VIDEO`/`POLL`/`QUESTION`/`LINK`/`PROPOSAL`/`OUTCOME`, body, media, status `VISIBLE`/`HIDDEN_BY_MODERATION`/`DELETED`; attribution is never rewritten — deletion hides, it does not reassign). `StrandEdge` (the Weave: `fromStrandId`, `toStrandId`, kind `REPLY`/`BRANCH`/`REFERENCE`/`INSPIRATION`/`REMIX`/`MERGE_SOURCE`, actor; hierarchical kinds stay inside one Loop and are acyclic; `REFERENCE`/`MERGE_SOURCE` are cross-references stored separately; unique `(fromStrandId, toStrandId, kind)`). `LoopParticipant`, `LoopSubscription`, `LoopReaction`, `LoopOutcome` (at most one current outcome per Loop; superseding creates a new row and marks the old one superseded, never rewrites history), `LoopInvitation`, `LoopModerationRecord` (append-only; creators cannot delete moderation records).

### 6.4 Spaces (M3)

`Space` (owner, name unique-per-scope, description, category, visibility, cover/profile media), `SpaceMember` (roles `OWNER`/`ADMIN`/`MODERATOR`/`MEMBER`, unique pair), `SpaceInvitation`, `SpaceRule` (ordered, versioned), `SpaceAnnouncement`. Roles are enforced server-side on every mutation.

### 6.5 Messaging (M3)

`Conversation` (type `DIRECT`/`GROUP`, creator), `ConversationParticipant` (`muted`, `lastReadMessageId?`, unique pair), `Message` (conversation, sender, body, status, server-generated id, `clientId` unique per sender for idempotent retries), `MessageAttachment`, `MessageReaction`, `MessageReadState`, `MessageRequest` (separate from normal conversations). Durability rule: a WebSocket send is never proof of storage — the REST write to PostgreSQL is the source of truth; the socket event follows it.

### 6.6 Notifications (M1 basic, M3 full)

`Notification` (`userId`, `type`, `actorId?`, `postId?`, `loopId?`, `strandId?`, `conversationId?`, `data` JSONB for genuinely flexible payload only, `readAt?`, `groupKey?` for grouping), `NotificationPreference` (per-user, per-type toggles, quiet hours), `NotificationDelivery` (channel `IN_APP`/`PUSH`/`EMAIL`, status, attempts, `deliveredAt?`). Deduplication key: `(userId, type, groupKey)` within a short window.

### 6.7 Trust and safety (M1 report, M4 workflow)

`Report` (`reporterId`, `targetType` `USER`/`POST`/`COMMENT`/`LOOP`/`STRAND`/`SPACE`/`MESSAGE`, `targetId`, `reason`, `context?`, `status`), `ModerationAction` (`reportId?`, `moderatorId`, `targetType`, `targetId`, `action`, `reason`), `ModerationAppeal` (`actionId`, `appellantId`, `status`), `UserRestriction` (`userId`, `type`, `reason`, `expiresAt?`, `createdById`).

### 6.8 Analytics (M3+)

`EventRecord` (`userId?`, `event` from the §22.3 taxonomy, `properties` JSONB, `occurredAt`, `sessionId?`), `UserActivityAggregate`, `LoopActivityAggregate`, `CreatorAnalyticsAggregate` (daily rollups computed by BullMQ jobs, never by request handlers). Analytics respects privacy/consent; no unnecessary personal data.

## 7. Migration discipline

- Never edit an applied migration. Always `prisma migrate dev --name <change>` locally; `prisma migrate deploy` in staging/production. Review generated SQL line by line before committing.
- A database change is a schema change **and** a migration **and** a `docs/DATABASE.md` update, in the same PR (see `CONTRIBUTING.md`).
- CI validates migrations: `prisma migrate diff --from-migrations --to-schema-datamodel prisma/schema.prisma --shadow-database-url "$DATABASE_URL" --exit-code`, then `prisma migrate deploy` on a scratch database.
- **Current state: no migration has run.** `apps/api/prisma/migrations/` is empty. The first migration (`init`) is created once the Prisma engine download blocker is cleared (see `docs/ROADMAP.md`).
- Connection pooling (`PgBouncer` in transaction mode) is planned from M4; the schema is read-replica-ready (no cross-database assumptions).

## 8. Seed

`apps/api/prisma/seed.ts` (run with `pnpm --filter @kyro/api prisma:seed`):

- Refuses to run in production (`NODE_ENV=production` throws).
- Idempotent: the nine initial interest categories (Entertainment, Education, Technology, Lifestyle, Sports, Creative arts, Business, General discussions, Other interests) are upserted by slug; running twice changes nothing.
- Creates one admin-flagged test account (`admin@kyro.local`, username `kyro-admin`, role `ADMIN`, profile visibility `PRIVATE`) **only** when `SEED_DEVELOPMENT=true` **and** `SEED_ADMIN_PASSWORD` is set. There is no default password anywhere in the file; the password is hashed with Argon2id and never logged. If the account already exists, nothing happens.
- The seed has not been run. It cannot run until the Prisma client is generated and the first migration has been applied.

## 9. Local services

Canonical path (requires Docker): `docker compose -f infrastructure/docker/docker-compose.yml up -d` — PostgreSQL 16 (`postgres:16-alpine`, database `kyro`, user `kyro`, named volume `kyro-postgres-data`, healthcheck `pg_isready`, port `127.0.0.1:5432`) and Redis 7 (`redis:7-alpine`, AOF persistence via `--appendonly yes`, named volume `kyro-redis-data`, healthcheck `redis-cli ping`, port `127.0.0.1:6379`). Both services bind to localhost only.

The M0 build machine had no Docker, so verification used native apt-installed PostgreSQL 16.16 and Redis 7.0.15. Compose remains the canonical path and is what CI uses. `DATABASE_URL` for local development is `postgresql://kyro:kyro@localhost:5432/kyro?schema=public` (see `.env.example`).

## 10. Backup and restore runbook

Scripts: `infrastructure/database/backup.sh` and `infrastructure/database/restore.sh`. Both refuse to run against anything that does not look local: they only accept a `DATABASE_URL` containing `localhost` or `127.0.0.1`.

### 10.1 Backup

```bash
export DATABASE_URL=postgresql://kyro:kyro@localhost:5432/kyro?schema=public
./infrastructure/database/backup.sh
# Writes infrastructure/database/backups/kyro-<UTC timestamp>.dump
# (pg_dump --format=custom)
```

### 10.2 Restore (scratch database, verified)

```bash
./infrastructure/database/restore.sh <backup-file>
# Restores into a throwaway database (kyro_restore_test), never the live
# development database. It then compares table row counts between the live
# database and the restored copy for all M0 tables
# (users, profiles, user_sessions, user_preferences, interest_categories,
# user_interests, user_privacy_settings, follows, follow_requests, blocks,
# mutes, audit_logs), drops the scratch database, and prints the elapsed time.
# Any mismatch aborts with an error before the scratch database is dropped.
```

**The restore test has NOT been run.** It cannot be run until the first migration has been applied and there is a database to back up. Do not claim otherwise. When it is run, record the date, the backup file and the elapsed time here and in the M0 verification report.

### 10.3 Retention (open)

The specification requires documented retention policies (Part 14.11) but gives no durations. Proposed for approval in M1: 30-day soft-delete grace, 90-day backup expiry. Not decided.

## 11. Open decisions affecting the database

- D-05 username rules (provisional in `packages/validation`: 3–30 characters, lowercase letters/digits/underscore/dot, starting with a letter, no consecutive dots, must not end with a dot or underscore, reserved list of 15 names). Founder confirmation pending.
- D-07 password hashing: Argon2id recommended (OWASP); bcrypt is the fallback if native build issues arise on the target host.
- D-15 categories as data (implemented: `InterestCategory` table, nine seeded categories).
- D-16 private-account model: `FollowRequest` exists in the schema; whether follow requests ship with private profiles in M3 is to be confirmed.
- Admin/moderation roles: `UserRole` (`USER`, `MODERATOR`, `ADMIN`) exists in the schema; the assignment procedure is defined in M1 (only by an existing admin, via a documented procedure).
