# ADR-007 — Deferred decisions: Socket.IO, S3 provider, email provider, hosting

**Status:** Proposed (deferrals recorded; each decision due at the milestone named)
**Date:** 8 December 2026
**Decides:** Implementation plan decisions D-08, D-09, D-10, D-11 — recorded as deferred, not decided.

## Context

Four decisions are required by later milestones but not by M0, and deciding them now would mean choosing vendors and protocols before the code that uses them exists. The specification either defers them explicitly or names no provider. Each is recorded here with its due milestone so it is not forgotten or decided silently.

## Deferred decisions

### D-11 — WebSocket library (due M2)

- **Question:** Socket.IO vs native `ws` via the NestJS gateway.
- **Specification's first suggestion:** Socket.IO with the Redis adapter (rooms, reconnection and fallback transports are built in). This is a suggestion, not a decision already taken.
- **Due:** M2, when the Weave engine and the first real-time Loop events land. No WebSocket gateway exists in M0; no client library is installed for it.
- **Consequence of deferring:** none in M0 — nothing in M0 needs a socket.

### D-09 — S3-compatible storage provider (due M1)

- **Question:** which S3-compatible provider (and CDN) hosts media.
- **Candidates to evaluate:** Cloudflare R2 (zero egress) vs AWS S3 vs DigitalOcean Spaces, on cost, deliverability and operational complexity.
- **Due:** before M1 media work (the media-upload foundation). M0 has no media code; local media uses a filesystem-backed stub behind the `Media` interface only from M1.
- **Consequence of deferring:** none in M0.

### D-08 — Email provider (due M1)

- **Question:** which transactional email provider handles verification, password reset and notification emails.
- **Candidates to evaluate:** Resend vs AWS SES vs Postmark, on cost, deliverability and Nigeria reach.
- **Due:** before M1 auth work. Development uses console logging only; no real mail is sent from a dev machine.
- **Consequence of deferring:** none in M0 — no email is sent in M0.

### D-10 — Production hosting (due M4)

- **Question:** which managed or container-based platform hosts the production backend.
- **Specification's direction:** the exact provider is selected after evaluating cost, availability, regional latency, database reliability, storage, CDN, scaling and operational complexity (§26.4). The specification deliberately defers this to an evaluation.
- **Due:** M4. No infrastructure-provider assumptions are hardcoded into the domain architecture.
- **Consequence of deferring:** none in M0–M3; local development uses Docker Compose (canonical) or native services, and CI uses service containers.

## Alternatives considered

- **Decide all four now:** rejected — choosing a hosting provider, a storage vendor, an email vendor and a realtime library before any of them is used would lock in vendors on speculation and would have to be revisited anyway when real usage data exists.

## Consequences

- Each deferred decision gets its own ADR (or an update to this one) at its due milestone, before the work that depends on it starts.
- No code may assume a specific provider for any of these four: no provider SDK is installed, no provider-specific URL or credential is referenced, and the `Media` and notification designs keep the provider behind an interface.
