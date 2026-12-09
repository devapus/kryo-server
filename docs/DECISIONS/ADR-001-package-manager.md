# ADR-001 — Package manager: pnpm 10.34.9

**Status:** Accepted
**Date:** 8 December 2026
**Decides:** Implementation plan decision D-12 (in part — package manager) and specification §12.10 (pnpm workspaces).

## Context

> **Note (8 December 2026, repository split):** the layout described below was the M0 scaffold. Per ADR-002 (founder decision, 8 December 2026) `kryo-server` is now backend-only: `apps/api` and four shared packages (`packages/types`, `packages/validation`, `packages/contracts`, `packages/config`). `apps/mobile` and `packages/design-tokens` moved to the mobile repository. The package-manager decision itself is unchanged.

The specification requires pnpm workspaces and Turborepo (§12.10, Part 13). The monorepo has two apps (`apps/api`, `apps/mobile`) and five shared packages (`packages/types`, `packages/validation`, `packages/contracts`, `packages/design-tokens`, `packages/config`), linked with `workspace:*` dependencies. The package manager determines install reproducibility, workspace linking, CI setup and the lockfile format.

## Decision

**pnpm 10.34.9** is the package manager for the Kyro monorepo. Installed via `npm install -g pnpm@10`; the exact version is pinned in CI (`.github/workflows/ci.yml` uses `pnpm/action-setup@v4` with version `10.34.9`) and in `packageManager` field expectations. `pnpm-workspace.yaml` declares the workspace (`apps/*`, `packages/*`) and `onlyBuiltDependencies` for `prisma`, `@prisma/engines`, `argon2`, `msgpackr-extract` and `esbuild` (pnpm 10 blocks postinstall scripts by default; these packages need their build scripts to function — Prisma engine binaries and the Argon2 native binding).

Verified on the build machine: Node v24.22.1, pnpm 10.34.9.

## Alternatives considered

- **npm workspaces:** the default on the machine (npm 10.9.4 was present), but the specification explicitly requires pnpm workspaces, and npm's workspace linking and lockfile handling differ from what the spec's tooling assumes.
- **Yarn:** not needed if pnpm is adopted per the specification; no advantage over pnpm for this layout.
- **Bun:** Bun 1.4.4 was available on the build machine, but it is not the specified package manager and its workspace behaviour is not what the specification or CI assumes.

## Consequences

- All install, run and test commands use `pnpm` (`pnpm install`, `pnpm --filter @kyro/api …`, `pnpm dev`, `pnpm test`). Contributors must install pnpm 10; the root README documents this.
- `pnpm-lock.yaml` is the lockfile of record; CI installs with `--frozen-lockfile`.
- `onlyBuiltDependencies` must be updated if a new dependency needs a postinstall build script.
