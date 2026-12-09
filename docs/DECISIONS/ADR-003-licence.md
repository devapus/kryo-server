# ADR-003 — Licence: MIT (provisional)

**Status:** Provisional (pending founder confirmation of decision D-03)
**Date:** 8 December 2026
**Decides:** Implementation plan decision D-03 — licence.

## Context

The specification does not state a licence. The first commit needs a licence file, and the repository is public, so the choice cannot be deferred past the first push.

## Decision

**MIT licence**, as written in `LICENSE` (Copyright (c) 2026 Kyro). This matches the SupaGuard precedent (MIT) in the founder's other work.

## Alternatives considered

- **Apache 2.0:** adds an explicit patent grant; more text and more obligations for contributors. No patent concern has been raised for Kyro.
- **No licence / all rights reserved:** a public repository without a licence grants no reuse rights, which would block legitimate community contribution and reuse. Not suitable for a public repo.
- **GPL-family copyleft:** would constrain how the code (including the mobile app and any future commercial use) can be combined and distributed. No reason to adopt copyleft has been given.

## Consequences

- Anyone may use, copy, modify and distribute the code under the MIT terms, with the copyright notice retained.
- The choice is provisional: if the founder wants a different licence, it must change before the first push (changing a licence after public release is materially harder). The root README notes the provisional status.
