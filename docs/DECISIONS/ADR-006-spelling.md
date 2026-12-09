# ADR-006 — Spelling: Kyro brand vs `kryo-server` repo

**Status:** Proposed (pending founder confirmation of decision D-02)
**Date:** 8 December 2026
**Decides:** Implementation plan decision D-02 — spelling.

## Context

The specification is inconsistent on spelling: the document title says **KYRO**, the body consistently says **Kyro**, and the repository is named **kryo-server**. The package scope is `@kyro/*`, the app name is `Kyro`, the mobile package is `com.kyro.app`, and the scheme is `kyro`. The mismatch is cosmetic but touches the brand name, package names, app name and store listings, so it must be settled once, early — not "fixed" unilaterally by any one contributor.

## Decision (recommended)

- **Kyro** is the canonical brand and product name (title case in prose, `KYRO` in the specification title only).
- **`@kyro/*`** is the package scope (already used throughout the monorepo).
- **`kryo-server`** remains the repository name unless the founder wants a rename. A rename to `kyro` can be done later without moving code.
- The mobile app name is `Kyro`; the Android package is `com.kyro.app`; the URL scheme is `kyro`.

## Alternatives considered

- **Rename the repository to `kyro` now:** clean, but the repository is empty and unpushed, so the rename is cheap at any point before the first push — and it is the founder's repository in his personal account, so the rename is his call, not an engineering decision.
- **Rename the product to "Kryo" to match the repo:** rejected — the specification uses "Kyro" consistently in the body and the tagline/brand material is built around it. Changing the product name to match a repository name would be backwards.
- **Rename packages to `@kryo/*`:** rejected for the same reason; `@kyro/*` already matches the brand.

## Consequences

- All documentation, UI copy and package names use "Kyro"; the repository URL remains `github.com/devapus/kryo-server` until/unless the founder renames it.
- If the founder renames the repository, the clone URL in the README and the implementation plan must be updated in the same change; no code moves.
- Do not rename unilaterally.
