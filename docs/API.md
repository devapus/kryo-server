# Kyro — API

**Source:** specification Parts 12.8, 15, 16; implementation plan §5; `packages/contracts`, `packages/types`, `apps/api/src`.
**Status:** M0. This document describes the API as built. Live endpoints are only the three listed in §2. Everything else in the specification's endpoint catalogue (§15) is planned for M1–M3 and is listed in §7 for reference — none of it exists yet.

## 1. Conventions

- **REST** for the application API; WebSockets for real-time event delivery only, never as a replacement for the REST API.
- **Base path:** `/api/v1`. All product endpoints live under it (health probes are the exception — see §2).
- **Versioning:** versioned endpoints (`/api/v1`). A breaking change requires a new version, not a silent change to v1.
- **Documentation:** OpenAPI/Swagger UI at `/docs` (generated from the NestJS application in `main.ts`). `packages/contracts` holds the endpoint catalogue; the test suite (`apps/api/test/contracts.spec.ts`) fails if the live Swagger document and the catalogue drift apart.
- **Correlation:** every request gets an id (Fastify's built-in request id), echoed as the `X-Request-Id` response header. The same id appears in `meta.requestId` / `error.requestId` and in server logs.
- **Validation:** the global `ValidationPipe` validates all input (`whitelist: true`, `forbidNonWhitelisted: true`, `transform: true`). Unknown fields are rejected. Business logic lives in services, not controllers.
- **Idempotency:** required for critical operations (spec §12.8). The mechanism per operation is defined when the operation is built (for example, the BullMQ job id is the idempotency key for queue work; `Message.clientId` is unique per sender for idempotent message retries in M3). No idempotency mechanism exists in M0 because no mutating endpoint exists yet.
- **Rate limiting:** required by the specification (Part 17), with no values given. Rate-limit numbers are an open item for M1. The Redis rate-limit store is wired in M0; limits are enforced from M1. See `docs/SECURITY.md`.

## 2. Live endpoints (M0)

These are the only endpoints that exist. All are unauthenticated.

| Method | Path            | Description                                                                                                                                                        | Success                                                                                                  |
| ------ | --------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------ | -------------------------------------------------------------------------------------------------------- |
| `GET`  | `/health`       | Liveness probe. Returns 200 whenever the process is running; checks nothing else, so an orchestrator can restart a wedged process without waiting on the database. | `200` — `{ data: { status: "ok", service: "kyro-api", version: "0.1.0", uptimeSeconds: <n> } }`          |
| `GET`  | `/health/ready` | Readiness probe. Runs a real `SELECT 1` against PostgreSQL and a real `PING` against Redis, measures each, and reports per-dependency status.                      | `200` when every dependency is up; `503` with the readiness payload when any dependency is down (see §3) |
| `GET`  | `/api/v1`       | API information: name, version, documentation location.                                                                                                            | `200` — `{ data: { name: "Kyro API", version: "v1", status: "ok", docs: "/docs" } }`                     |
| `GET`  | `/docs`         | Swagger UI (not a versioned API endpoint).                                                                                                                         | HTML                                                                                                     |

Note: the API version reported by `GET /health` is `0.1.0` (the application version in `health.service.ts`); the API path version is `v1`. These are different values and both are correct as built.

## 3. Response envelope

Every response uses one of two shapes. Controllers return plain data; the `EnvelopeInterceptor` wraps success, and the global exception filter builds failure. The builders live in `apps/api/src/common/envelope/envelope.ts`; the types live in `packages/types`.

### 3.1 Success

```json
{
  "data": { "status": "ok", "service": "kyro-api", "version": "0.1.0", "uptimeSeconds": 42 },
  "meta": { "requestId": "req-abc123" }
}
```

`meta.requestId` is always present. `meta.page` is present only on paginated list responses (see §5).

### 3.2 Failure

```json
{
  "error": {
    "code": "VALIDATION_ERROR",
    "message": "Username must be at least 3 characters",
    "details": [{ "field": "username", "message": "Username must be at least 3 characters" }],
    "requestId": "req-abc123"
  }
}
```

`details` is present only for validation failures. Internal detail is never leaked: an unexpected error becomes `INTERNAL_ERROR` with the generic message "An unexpected error occurred. Please try again."

### 3.3 Readiness failure (special case)

A readiness probe that finds a dependency down is not an application error. It returns the readiness payload as a **success-shaped** body with HTTP 503, so load balancers and clients can distinguish "unhealthy" from "broken":

```json
{
  "data": {
    "status": "not_ready",
    "checks": {
      "database": { "status": "up", "latencyMs": 3 },
      "redis": { "status": "down", "latencyMs": 12, "error": "Connection refused" }
    }
  },
  "meta": { "requestId": "req-abc123" }
}
```

## 4. Error codes

| Error code         | HTTP status                   | Meaning                                                                                        |
| ------------------ | ----------------------------- | ---------------------------------------------------------------------------------------------- |
| `VALIDATION_ERROR` | 400                           | Input failed validation. `details` lists field-level messages.                                 |
| `UNAUTHORIZED`     | 401                           | No valid session. (Planned — no authenticated endpoint exists in M0.)                          |
| `FORBIDDEN`        | 403                           | Authenticated but not permitted (ownership, membership, participation, visibility). (Planned.) |
| `NOT_FOUND`        | 404                           | The resource does not exist, or the caller may not see it.                                     |
| `CONFLICT`         | 409                           | The request conflicts with current state (for example a duplicate unique value).               |
| `RATE_LIMITED`     | 429                           | Rate limit exceeded. (Enforced from M1.)                                                       |
| `INTERNAL_ERROR`   | 500 (and any unmapped status) | Unexpected server error. Generic message only.                                                 |

The mapping is implemented in `errorCodeForStatus` (`apps/api/src/common/envelope/envelope.ts`).

## 5. Pagination

Cursor pagination for feeds and large collections; no unbounded queries.

- Query parameters: `cursor` (opaque, optional) and `limit` (integer, default 20, minimum 1, maximum 100). Implemented in `packages/validation` (`paginationQuerySchema`) and `apps/api/src/common/pagination/cursor-pagination.ts`.
- The cursor is a base64url encoding of the last seen row's `createdAt|id` pair. Clients must treat it as opaque and pass it back verbatim. An invalid cursor is a client error, not a silent reset to the first page.
- Responses carry pagination metadata in `meta.page`:

```json
{
  "data": ["..."],
  "meta": {
    "requestId": "req-abc123",
    "page": { "nextCursor": "MjAyNi0xMi0wOFQx...", "limit": 20 }
  }
}
```

`nextCursor` is `null` when there is no next page. Cursor pagination is stable under concurrent inserts, unlike offset pagination.

No paginated endpoint exists in M0; the helpers and types are in place for M1.

## 6. Authentication (planned — M1)

No authenticated endpoint exists in M0, and no token is issued or accepted yet. The planned design (spec §15.1, §17.1; plan D-06/D-07) is:

- `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-email`, `POST /auth/verify-phone`, `GET /auth/me`.
- Email + password for M1; email verification required before posting or Loop creation (reading allowed unverified); phone verification optional later. Proposed, not confirmed — decision D-06 needs founder confirmation.
- Passwords hashed with Argon2id (decision D-07); access-token expiry, refresh-token rotation, session revocation, brute-force protection and rate limiting. Refresh tokens are stored hashed in `UserSession`; rotation and revocation land with the Auth module in M1.
- Tokens are stored in Expo SecureStore on the mobile client — never AsyncStorage, never hardcoded, never logged.
- The configuration placeholders `JWT_ACCESS_SECRET` / `JWT_REFRESH_SECRET` exist in M0 only so configuration validation can be exercised; placeholder values are refused in production. Real auth lands in M1.

## 7. Planned endpoint catalogue (spec Part 15 — not implemented)

Listed for reference only. An endpoint is added to `packages/contracts` `ENDPOINTS` — and to this section as live — only when its milestone implements it with real business logic. Do not create placeholder endpoints.

| Area               | Endpoints                                                                                                                                                                                                                                                                                                                      | Milestone                   |
| ------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | --------------------------- |
| Authentication     | `POST /auth/register`, `POST /auth/login`, `POST /auth/logout`, `POST /auth/refresh`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `POST /auth/verify-email`, `POST /auth/verify-phone`, `GET /auth/me`                                                                                                          | M1                          |
| Users and profiles | `GET /users/:username`, `PATCH /users/me`, `GET /users/:id/followers`, `GET /users/:id/following`, `POST /users/:id/follow`, `DELETE /users/:id/follow`, `POST /users/:id/block`, `DELETE /users/:id/block`, `POST /users/:id/mute`, `DELETE /users/:id/mute`                                                                  | M1                          |
| Posts              | `POST /posts`, `GET /posts/:id`, `PATCH /posts/:id`, `DELETE /posts/:id`, `GET /feed/home`, `GET /feed/following`, `POST /posts/:id/reactions`, `DELETE /posts/:id/reactions`, `POST /posts/:id/comments`, `GET /posts/:id/comments`, `POST /posts/:id/repost`, `POST /posts/:id/bookmark`, `DELETE /posts/:id/bookmark`       | M1                          |
| Loops              | `POST /loops`, `GET /loops`, `GET /loops/:id`, `PATCH /loops/:id`, `DELETE /loops/:id`, `POST /loops/:id/participate`, `GET /loops/:id/participants`, `POST /loops/:id/subscribe`, `DELETE /loops/:id/subscribe`, `POST /loops/:id/invitations`, `POST /loops/:id/resolve`, `POST /loops/:id/pause`, `POST /loops/:id/archive` | M2                          |
| Weave and Strands  | `POST /loops/:loopId/strands`, `GET /loops/:loopId/strands`, `GET /strands/:id`, `PATCH /strands/:id`, `DELETE /strands/:id`, `POST /strands/:id/edges`, `GET /strands/:id/edges`, `DELETE /strand-edges/:id`, `GET /loops/:loopId/weave`, `GET /loops/:loopId/weave/:strandId`                                                | M2                          |
| Spaces             | `POST /spaces`, `GET /spaces`, `GET /spaces/:id`, `PATCH /spaces/:id`, `POST /spaces/:id/join`, `POST /spaces/:id/leave`, `GET /spaces/:id/members`, `POST /spaces/:id/invitations`                                                                                                                                            | M3                          |
| Messaging          | `POST /conversations`, `GET /conversations`, `GET /conversations/:id`, `GET /conversations/:id/messages`, `POST /conversations/:id/messages`, `POST /conversations/:id/read`, `POST /conversations/:id/mute`                                                                                                                   | M3                          |
| Discovery          | `GET /discover`, `GET /discover/trending`, `GET /discover/loops`, `GET /discover/people`, `GET /discover/spaces`, `GET /search`                                                                                                                                                                                                | M1 (basic search) / M3      |
| Notifications      | `GET /notifications`, `POST /notifications/:id/read`, `POST /notifications/read-all`, `GET /notifications/preferences`, `PATCH /notifications/preferences`                                                                                                                                                                     | M1 (basic) / M3             |
| Moderation         | `POST /reports`, `GET /moderation/reports`, `GET /moderation/reports/:id`, `POST /moderation/actions`, `POST /moderation/appeals`                                                                                                                                                                                              | M1 (report) / M4 (workflow) |

The Weave retrieval endpoints must support efficient retrieval of a branch or a bounded section of the Weave. The entire graph must never be returned by default.

## 8. WebSocket events (planned — M3)

No WebSocket gateway exists in M0. Proposed event names from the specification (Part 16) — the final catalogue must be documented here when the gateway lands:

- Messaging: `message:send`, `message:created`, `message:delivered`, `message:read`, `message:reaction`, `message:deleted`.
- Presence: `presence:online`, `presence:offline`, `presence:update`.
- Typing: `typing:start`, `typing:stop`.
- Notifications: `notification:new`, `notification:read`.
- Loops: `loop:strand_created`, `loop:strand_updated`, `loop:strand_removed`, `loop:participant_joined`, `loop:resolved`, `loop:activity`.

Every event must include sufficient identifiers and timestamps for reconciliation. Sockets are authenticated; room membership is authorised; payloads are validated; event submission is rate-limited; clients cannot impersonate another sender; server-generated identifiers are used; reconnects, duplicate delivery and durable recovery for important events are handled. See `docs/ARCHITECTURE.md` §7.

## 9. Mobile client

> **Note (8 December 2026, repository split):** the mobile client lives in the mobile repository (`devapus/kyro-mobile`, provisional name). What follows describes the client as built at M0; it is kept here because it documents what this API's clients must do, not because the code is in this repository.

`apps/mobile/src/services/api.ts` is the typed fetch client: base URL from `EXPO_PUBLIC_API_URL`, correlation-ID header, envelope parsing, typed error mapping, retry only for idempotent GETs. It talks to the live `/health` endpoint in M0 (`useApiHealth` hook).
