# ADR-005 — Test runners: Vitest (API/packages) + Jest (mobile)

**Status:** Provisional (pending founder confirmation of decision D-12)

> **Note (8 December 2026, repository split):** the Jest half of this decision now belongs to the mobile repository (`devapus/kyro-mobile`, provisional name). This repository runs Vitest for the API and shared packages only. The reasoning below is kept as the record of why the split was chosen at M0.
> **Date:** 8 December 2026
> **Decides:** Implementation plan decision D-12 — test runner.

## Context

The specification allows Jest or Vitest, "selected consistently" (§12.9), with Supertest for HTTP integration tests, React Native Testing Library, Expo-compatible testing configuration, and Detox or an appropriate mobile E2E solution after validating Expo compatibility. The plan (§8, D-12) proposed Vitest for unit tests with Supertest for HTTP integration, and "do not mix" runners.

The live tree shows a split, and it is deliberate rather than an oversight:

- **API and shared packages:** Vitest 5.1.2 (`apps/api`: `test` → `vitest run`; `test:e2e` → `vitest run --config vitest.e2e.config.ts`) + Supertest 7.1.4 for HTTP integration tests. Unit tests cover the envelope, cursor pagination, config validation and health service; e2e tests cover the health endpoints, the queue `ping` job and the contracts drift check.
- **Mobile app:** Jest 30.5.2 with `jest-expo` 58.0.16 and React Native Testing Library 14.1.1 (`apps/mobile`: `test` → `jest`).

## Decision

- **Vitest 5.1.2 for API and shared-package unit tests; Supertest 7.1.4 for HTTP integration tests.**
- **Jest 30.5.2 with `jest-expo` 58.0.16 for mobile tests**, with React Native Testing Library for component tests.
- The "do not mix runners" guidance from the plan applies **within each runtime** (Node vs React Native), not across them.

## Why the split is justified

Vitest has no React Native/Expo test preset and cannot run React Native component tests; `jest-expo` is the Expo-supported runner for the mobile app, matched to the pinned SDK (58.1.1, see ADR-004). Forcing one runner across both runtimes would mean either running mobile component tests on a runner that cannot execute them, or running the Node API tests on a Jest setup that gains nothing over Vitest's ESM-native, fast unit-test execution. Each runtime uses the runner its ecosystem supports, and each runner is used consistently within its runtime.

## Alternatives considered

- **Jest everywhere:** works for mobile, but the API's ESM-native Vitest setup is faster and matches the Vite-era tooling the plan anticipated; switching the API to Jest would gain nothing and would need a second Jest configuration to maintain.
- **Vitest everywhere:** not viable for mobile — no React Native/Expo preset exists, so component tests could not run.
- **A single runner plus Detox for mobile E2E:** Detox (or an appropriate mobile E2E solution) is a future addition for E2E journeys (spec §12.9, Part 27), not a replacement for the unit-test runner. It is validated for Expo compatibility when M3 E2E work begins.

## Consequences

- Contributors run `pnpm test` at the root (Turbo runs each workspace's tests with its own runner) or `pnpm --filter @kyro/api test` / `pnpm --filter @kyro/mobile test` per workspace.
- API e2e tests (`test:e2e`) need PostgreSQL + Redis; they are part of the M0 verification gate (G4/G5) and CI.
- The mobile test command is Jest; do not add Vitest configuration to `apps/mobile`, and do not add Jest configuration to `apps/api`.
- No test pass is claimed in M0 documentation: test files exist, but no executed test run with counts is reported here. Test results are reported with evidence in the M0 verification report once the gate runs.
