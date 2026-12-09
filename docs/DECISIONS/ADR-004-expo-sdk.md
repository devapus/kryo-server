# ADR-004 — Expo SDK 58.1.1

**Status:** Accepted (amended 8 December 2026 — see addendum)

> **Note (8 December 2026, repository split):** this decision now belongs to the mobile repository (`devapus/kyro-mobile`, provisional name). It is kept here as the record of the SDK pinned at M0 scaffold time; future SDK bumps are recorded in the mobile repository, not here.
> **Date:** 8 December 2026
> **Decides:** Implementation plan decision D-04 — Expo SDK version.

## Context

The specification says "Expo SDK using the current stable compatible release" (Part 12.1) without a number. The SDK version pins every native dependency in the mobile app (Expo Router, React Native, Reanimated, Jest preset), so it must be recorded exactly and bumped deliberately, never by accident.

## Decision

**Expo SDK 58.1.1** (`expo` pinned exact in `apps/mobile/package.json`). Pinned companion versions, as installed at scaffold time (8 December 2026):

| Package                          | Version |
| -------------------------------- | ------- |
| `expo`                           | 58.1.1  |
| `expo-router`                    | 58.0.34 |
| `react-native`                   | 0.88.1  |
| `react` / `react-dom`            | 19.3.0  |
| `expo-constants`                 | 58.0.16 |
| `expo-linking`                   | 58.0.17 |
| `expo-splash-screen`             | 58.0.15 |
| `expo-status-bar`                | 58.0.5  |
| `expo-web-browser`               | 58.1.0  |
| `@expo/vector-icons`             | 15.1.1  |
| `babel-preset-expo`              | 58.0.28 |
| `jest-expo`                      | 58.0.16 |
| `react-native-reanimated`        | 4.7.1   |
| `react-native-safe-area-context` | 5.11.1  |
| `react-native-screens`           | 4.30.1  |
| `react-native-web`               | 0.21.4  |
| `react-native-worklets`          | 0.13.0  |

The app is configured with the New Architecture enabled (`newArchEnabled` in `app.json`), package `com.kyro.app`, scheme `kyro`, portrait orientation, typed routes enabled. The mobile README (`apps/mobile/README.md`) records the same versions.

## Alternatives considered

- **An older SDK:** no reason to pin an older release; 58.1.1 was the latest stable at scaffold time.
- **Floating the Expo version (`^58`):** rejected — a floating version would let an install silently pull a new SDK with different native dependencies. The SDK is bumped deliberately, with `expo-doctor` verification, as a discrete change.

## Consequences

- All Expo-managed native dependencies must be compatible with SDK 58; verify compatibility before installing any new library (spec §12.1).
- The app must not depend on Expo Go for all production functionality; move to Expo dev builds in M1, before any native feature lands.
- TypeScript in the mobile app follows the monorepo pin (5.9.3), even though the Expo template ships TypeScript 6 — the app follows the monorepo until the monorepo upgrades.

## Addendum — 8 December 2026 (founder direction)

- **SDK floor is 58, not an exact pin.** Expo SDK 58 and above: 58 is the minimum, and upgrades above 58 are allowed when verified with `expo-doctor` as a discrete, recorded change. This supersedes the "floating the Expo version rejected" position above. The working version stays 58.1.1 until a verified upgrade is made.
- **Tab navigation uses the NativeTab component** (Expo Router native tabs) instead of the JavaScript `Tabs` component. The exact import path and API must be verified against the installed `expo-router` 58.x package, not guessed. The five tabs remain Home, Discover, Create, Inbox, You, with Create prominent as the specification requires. Any limitation NativeTabs imposes on the prominent centre Create action must be reported, not silently worked around.
- This addendum is recorded in the mobile repository's copy of ADR-004 as well; the backend repository keeps this copy as the M0 record.
