# ADR-008 — Shared package home: source of truth in `kryo-server`, synced copies in the mobile repo

**Status:** Provisional (adopted for the repository split; founder confirmation still required when the mobile repository is created on GitHub)
**Date:** 8 December 2026
**Decides:** Where the shared packages live after the repository split (ADR-002, decision D-01).

## Context

At M0 the scaffold was one monorepo: `packages/types`, `packages/validation`, `packages/contracts`, `packages/design-tokens` and `packages/config` were linked into both `apps/api` and `apps/mobile` with `workspace:*` dependencies, so the API and the mobile app could never drift apart by construction. On 8 December 2026 the founder decided `kryo-server` is backend-only (ADR-002), and `apps/mobile` plus the mobile-only `packages/design-tokens` moved to a second repository (provisional name `devapus/kyro-mobile`).

That split leaves the remaining shared packages homeless in one direction: `packages/types`, `packages/validation` and `packages/contracts` are needed by both repositories — the API enforces them at runtime, and the mobile app needs the same types, the same Zod schemas and the same endpoint catalogue to stay in sync with the API. `packages/config` is backend-only (shared ESLint, Prettier and TypeScript base config for the API and its packages) and stays in `kryo-server` without a copy. `packages/design-tokens` is mobile-only and lives in the mobile repository (see ADR-004's note); it is not a shared package after the split.

## Decision

- **Source of truth:** `packages/types`, `packages/validation` and `packages/contracts` live in `kryo-server`. The backend owns the API contracts: a change to a type, a validation schema or the endpoint catalogue is made here first, with its API tests, and only then synced to the mobile repository.
- **Synced copies:** the mobile repository carries its own copies of the packages it needs. The copies are kept in sync by a drift-check script that runs in the mobile repository's CI against a pinned `kryo-server` reference (commit or tag) and fails the build when a copy differs from the source of truth. The script itself lives in the mobile repository; this ADR only fixes the direction of the check (backend is authoritative, mobile copies follow).
- **No silent long-term answer:** this arrangement is provisional. The long-term answer — publishing the packages to a registry, or a third shared-packages repository — is revisited when the mobile repository is created on GitHub, and must be decided explicitly by the founder. It must never be decided silently by whichever contributor touches the sync script first.

## Alternatives considered

- **Publish the packages to a registry (npm):** the clean long-term answer — both repositories depend on versioned packages and drift becomes a version bump, not a copy. Rejected for now: it needs a publishing workflow, versioning discipline and a scope/registry decision the founder has not made, and it would slow the M1 start. Revisit when the mobile repository is created.
- **A third shared-packages repository:** same benefit as publishing without a registry, but adds a third repository, a third CI pipeline and a third clone to every setup instruction for the same code. Rejected for now for the same reason; revisit with publishing.
- **Mobile owns the packages, backend copies them:** rejected — the API is the runtime enforcer of the contract (validation, envelope, Swagger). If the mobile app owned the schemas, the backend would be copying the definition of its own behaviour from a client repository.

## Consequences

- `kryo-server` keeps `packages/types`, `packages/validation`, `packages/contracts` and `packages/config`; the mobile repository keeps `packages/design-tokens` and synced copies of `types`, `validation` and `contracts`.
- Any change to a shared package in `kryo-server` must be followed by a sync to the mobile repository (or a note in the change that the mobile copy is deliberately behind, with a follow-up task). A change made only in a mobile copy and never proposed back here is a bug, not a local improvement.
- The drift check runs in the mobile repository's CI, not here — this repository cannot verify the mobile copies. The contract drift test in `apps/api` (`test/contracts.spec.ts`) still guards the API side: the live Swagger document must match `packages/contracts`.
- When the mobile repository is created on GitHub, the founder confirms (a) the repository name — `devapus/kyro-mobile` is provisional until then — and (b) whether this provisional sync arrangement stands or is replaced by published packages or a shared-packages repository. That confirmation is recorded here as an update to this ADR, not as a silent change to the sync script.
