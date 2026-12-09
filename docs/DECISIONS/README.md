# Kyro — Architecture Decision Records

Decision records for Kyro. Each ADR records context, decision, alternatives, consequences and status. Statuses: **Proposed** (recorded, awaiting founder confirmation), **Accepted** (confirmed), **Provisional** (adopted for M0 work, reversible, founder confirmation still required).

Significant technical decisions are recorded here. If a decision has consequences for security, privacy, data integrity, architecture or product identity, record it and raise it for approval instead of deciding silently. If the specification is silent or contradictory, record the gap and the interpretation chosen — do not silently change the specification.

## Index

| ADR                                       | Title                                                                               | Status      |
| ----------------------------------------- | ----------------------------------------------------------------------------------- | ----------- |
| [ADR-001](ADR-001-package-manager.md)     | Package manager: pnpm 10.34.9                                                       | Accepted    |
| [ADR-002](ADR-002-monorepo-location.md)   | Repository scope: `kryo-server` is backend-only                                     | Accepted    |
| [ADR-003](ADR-003-licence.md)             | Licence: MIT                                                                        | Provisional |
| [ADR-004](ADR-004-expo-sdk.md)            | Expo SDK 58.1.1 (mobile repo — see note)                                            | Accepted    |
| [ADR-005](ADR-005-test-runner.md)         | Test runners: Vitest (API/packages); Jest lives in the mobile repo                  | Provisional |
| [ADR-006](ADR-006-spelling.md)            | Spelling: Kyro brand vs `kryo-server` repo                                          | Proposed    |
| [ADR-007](ADR-007-deferrals.md)           | Deferred decisions: Socket.IO, S3 provider, email provider, hosting                 | Proposed    |
| [ADR-008](ADR-008-shared-package-home.md) | Shared packages: source of truth in `kryo-server`, synced copies in the mobile repo | Provisional |

## Decisions still open (no ADR yet)

From the implementation plan §8: D-05 username rules, D-06 auth methods, D-07 password hashing (Argon2id recommended), D-08 email provider (deferred, see ADR-007), D-09 S3 provider (deferred, see ADR-007), D-10 hosting (deferred, see ADR-007), D-11 WebSocket library (deferred, see ADR-007), D-13 styling (design-token StyleSheet in M0–M2; NativeWind re-evaluated in M3), D-14 age eligibility and child safety, D-15 categories as data (implemented), D-16 private-account model, D-17 analytics/consent. Each needs the founder's answer, or an ADR recording a delegated choice, before the milestone it blocks.
