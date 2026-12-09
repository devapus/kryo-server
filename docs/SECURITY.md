# Kyro — Security

**Source:** specification Part 17; implementation plan §8 (D-06, D-07, D-08, D-14, D-17).
**Status:** M0 skeleton. This document records the security principles from the specification and the controls already implemented in M0. It states no policy that the specification does not state. **Policy to be completed before M4** (private beta): the full security review, threat model and operational procedures are M4 deliverables, not M0 claims.

## 1. What M0 implements

| Control                                                              | State in M0                                                                                               |
| -------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| Zod-validated configuration, fail fast on missing required variables | Implemented (`apps/api/src/config/app.config.ts`)                                                         |
| `DATABASE_URL` required; must be a PostgreSQL connection string      | Implemented                                                                                               |
| CORS allow-list; wildcard rejected                                   | Implemented (`main.ts`, config)                                                                           |
| JWT placeholder secrets refused in production                        | Implemented (config validation)                                                                           |
| Global validation pipe: unknown fields rejected, input transformed   | Implemented (`main.ts`)                                                                                   |
| Global exception filter: internal detail never leaked to clients     | Implemented                                                                                               |
| Response envelope with request correlation id (`X-Request-Id`)       | Implemented                                                                                               |
| Structured JSON logging (pino); no secrets in logs                   | Implemented (logger module; see §6)                                                                       |
| Password hashing algorithm chosen for M1: Argon2id                   | Chosen, not yet used — no auth code exists in M0. Seed uses Argon2id for the optional admin test account. |
| Refresh tokens stored hashed                                         | Schema only (`UserSession.refreshTokenHash`); no auth code exists yet                                     |
| Role model for admin authorisation (`USER`, `MODERATOR`, `ADMIN`)    | Schema only; assignment procedure defined in M1                                                           |
| Append-only audit log                                                | Schema only (`AuditLog`); no writes yet                                                                   |
| PostgreSQL + Redis bound to localhost only in Docker Compose         | Implemented in `infrastructure/docker/docker-compose.yml`                                                 |
| Backup/restore scripts refuse non-local databases                    | Implemented; restore test not yet run                                                                     |
| `.env` git-ignored; `.env.example` placeholders only                 | Implemented                                                                                               |
| CI: format, lint, typecheck, tests, migration validation, build      | Implemented (`.github/workflows/ci.yml`)                                                                  |

## 2. Authentication (M1 — planned)

From the specification (§17.1):

- Secure password hashing using a suitable modern algorithm — **Argon2id** (decision D-07; OWASP-recommended; bcrypt is the fallback if native build issues arise on the target host).
- Access-token expiry.
- Refresh-token rotation or an equivalently secure session strategy.
- Session revocation.
- Logout.
- Account recovery.
- Email verification; optional phone verification.
- Brute-force protection.
- Rate limiting.

Auth methods for M1 (decision D-06, proposed, founder confirmation pending): email + password; email verification required before posting or Loop creation (reading allowed unverified); phone verification optional later.

No authentication exists in M0. No token is issued, accepted or stored by the API. Do not assume any endpoint is protected until the Auth module lands in M1.

## 3. Authorisation (M1 onwards — planned)

Server-side authorisation for every protected action (§17.2):

- Authentication guards.
- Role-based access control.
- Resource-level ownership checks.
- Space membership checks.
- Loop participation checks.
- Message participant checks.
- Visibility checks.

A hidden frontend control is not a security boundary. Profile privacy, post visibility, messaging permissions and Loop participation are enforced at the backend, not merely reflected in the frontend.

Admin endpoints (spec §15.10) must be protected by strict role-based authorisation. The role model exists in the schema (`UserRole`); the assignment procedure is defined in M1 — roles are assigned only by an existing admin, via a documented procedure. No user is an admin by default. The admin role model itself (who is an admin, how they are appointed) is an open item (plan §8, gap 7).

## 4. Privacy

User controls required by the specification (§17.3): profile visibility, post visibility, messaging permissions, follow permissions, notification preferences, blocking, muting, data export (when implemented), account deletion.

- Private media must not be publicly accessible through predictable object URLs. Signed URLs only (M1).
- Do not advertise end-to-end encryption unless it has been designed, implemented and independently assessed. An eventual E2EE system requires a dedicated threat model, key management design, multi-device strategy and recovery policy.
- Age eligibility and child-safety requirements must be established in launch policy and implemented in registration and moderation (decision D-14 — founder decision with legal advice for Nigeria and launch markets; no age is set).
- Analytics respects privacy and consent; no unnecessary personal data is collected. The consent model is open (decision D-17).

## 5. Security controls (spec §17.4)

Required across the system; M0 implements only the items marked as such in §1:

- TLS in transit.
- Secure secrets management.
- Database access restrictions.
- Input validation (implemented in M0 via the global validation pipe and Zod schemas).
- Output encoding.
- SQL injection prevention (Prisma parameterised queries; raw SQL only where measurably necessary).
- XSS prevention on web surfaces.
- CSRF protection where relevant.
- File upload validation (verify file type from content, not extension; validate contents; enforce size limits; restrict executable formats; scan unsafe files where appropriate) — M1 media work.
- Rate limiting (required, no values given — numbers to be proposed in M1; Redis store wired in M0, enforcement from M1).
- Audit logging (append-only `AuditLog`; writes land with the domains that generate auditable actions).
- Dependency scanning.
- Security updates.
- Backup protection.
- Least-privilege infrastructure access.

## 6. Logging and secrets rules

- Never log passwords, access tokens, refresh tokens or private message content (spec §26.5). Never commit secrets, credentials, tokens or private keys. `.env` is git-ignored; `.env.example` contains placeholders only.
- Never disable a security check to make a test pass.
- Never trust client-supplied authorisation claims.
- Never trust file extensions as proof of file type.
- Never expose private user data.
- Never use production secrets or data in local development.

## 7. Media security (M1 onwards)

See `docs/PRD.md` §12. Signed upload URLs, content-based MIME verification, size limits, private access controls, no binaries in PostgreSQL. Storage provider decision (D-09) is deferred to M1.

## 8. Real-time security (M3 — planned)

Authenticate the socket; authorise room membership; validate payloads; rate-limit event submission; prevent unauthorised room subscriptions; prevent clients from impersonating another sender; use server-generated identifiers; handle reconnects and duplicate delivery; provide durable recovery for important events. Redis coordinates delivery across instances. See `docs/API.md` §8.

## 9. What is still missing (to be completed before M4)

- Full security review (M4 deliverable).
- Threat model, including for any future E2EE work.
- Rate-limit numbers per endpoint (M1 proposal, for approval).
- Email provider decision (D-08) and the verification / password-reset flows that depend on it.
- Media limits (M1 proposal: 10 MB images, 100 MB / 60 s video, for approval).
- Retention and deletion timelines (M1 proposal: 30-day soft-delete grace, 90-day backup expiry, for approval).
- Admin appointment procedure and moderation role definitions (M1).
- Age eligibility and child-safety policy (D-14).
- Backup/restore verification (restore test not yet run — see `docs/DATABASE.md` §10.2).
- Dependency scanning and security-update process (to be wired into CI/operations before beta).
- Incident response process (M5 deliverable; monitoring and alerting set up in M4/M5).

Nothing in this document should be read as a claim that any of the above exists.
