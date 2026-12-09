# Kyro — Design System

> **Note (8 December 2026, repository split):** the design tokens now live in the mobile repository (`devapus/kyro-mobile`, provisional name) — `packages/design-tokens` moved there with the mobile app. This document still specifies the visual system, but its source of truth is no longer in this repository; token changes are made in the mobile repository.

**Source:** specification Part 21; `packages/design-tokens/src/index.ts` (the single source of truth, now in the mobile repository).
**Status:** M0. Tokens are defined and consumed by the mobile app through the theme provider. The component system (buttons, inputs, avatars, cards, sheets, skeletons, empty/error states, toasts) is specified here and built from M1 onwards; only the scaffold components (`ScaffoldScreen`, `ThemeToggle`) exist in M0.

## 1. Visual direction

Kyro should feel premium, expressive, distinctive and modern — bold without being visually exhausting.

- **Foundation:** midnight navy / deep charcoal.
- **Primary accent:** electric blue.
- **Secondary accent:** violet.
- **Highlight:** controlled coral / warm orange, used sparingly.
- **Surfaces:** neutral.
- **Type:** strong typographic hierarchy.
- **Spacing:** clear.
- **Motion:** purposeful.

Provide both dark and light themes. Dark-first is the initial brand direction, not a reason to neglect light mode.

### Avoid

Generic social media templates; excessive gradients; unnecessary glow effects; glassmorphism everywhere; excessive cards; overcrowded screens; tiny text; inconsistent spacing; excessive decorative animation; crypto-style visual clichés.

## 2. Tokens (quoted from `packages/design-tokens/src/index.ts`)

Screens must consume these tokens through the theme provider. Hardcoded hex values in screens are a defect, not a shortcut.

### 2.1 Colours

```ts
export const colors = {
  // Brand accents
  electricBlue: '#2E7CF6',
  electricBlueDark: '#1F5FD0',
  violet: '#7C5CFF',
  coral: '#FF6B4A',
  warmOrange: '#FF9E3D',

  // Dark theme foundation (default)
  dark: {
    background: '#0B1220',
    surface: '#131C2E',
    surfaceRaised: '#1A2438',
    surfaceMuted: '#0E1626',
    border: '#26334D',
    text: '#F2F5FA',
    textSecondary: '#A6B2C6',
    textMuted: '#6E7C94',
    onAccent: '#FFFFFF',
  },

  // Light theme
  light: {
    background: '#F6F8FC',
    surface: '#FFFFFF',
    surfaceRaised: '#FFFFFF',
    surfaceMuted: '#EDF1F7',
    border: '#D8DEE9',
    text: '#101828',
    textSecondary: '#475467',
    textMuted: '#7A8699',
    onAccent: '#FFFFFF',
  },

  // Semantic
  success: '#22A06B',
  warning: '#E8A13A',
  danger: '#E5484D',
  info: '#2E7CF6',
} as const;
```

`info` intentionally equals the primary accent (`#2E7CF6`). `ThemeName` is `'dark' | 'light'`; `themes` maps each name to its colour set.

### 2.2 Type scale (points)

Body text never goes below 14 on mobile.

```ts
export const fontSize = {
  display: 32,
  title: 24,
  heading: 20,
  subheading: 17,
  body: 16,
  bodySmall: 14,
  caption: 12,
} as const;

export const fontWeight = {
  regular: '400',
  medium: '500',
  semibold: '600',
  bold: '700',
} as const;

export const lineHeight = {
  tight: 1.15,
  normal: 1.4,
  relaxed: 1.6,
} as const;
```

### 2.3 Spacing (points, 4-point grid)

```ts
export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;
```

### 2.4 Radii (points)

```ts
export const radii = {
  sm: 6,
  md: 10,
  lg: 16,
  xl: 24,
  full: 999,
} as const;
```

### 2.5 Touch target

```ts
export const minTouchTarget = 44;
```

44 points is the minimum touch target — an accessibility requirement, not a suggestion.

## 3. Themes

Dark is the default theme. The theme provider (`apps/mobile/src/theme/ThemeProvider.tsx`) consumes `packages/design-tokens`; the theme store (`apps/mobile/src/store/themeStore.ts`) holds the user's choice, and `UserPreference.theme` (`SYSTEM`, `DARK`, `LIGHT`, default `SYSTEM`) persists it server-side from M1. The M0 app includes a working theme switch (`ThemeToggle`) that changes the rendered background.

## 4. Component system

Reusable components, built once and used consistently (spec §21.3). The design system must be consistent across the application; screens must not be built as isolated collections of unrelated components.

Components to build (from M1, as their screens land): Buttons, Inputs, Avatars, User cards, Post cards, Loop cards, Strand cards, Media viewers, Bottom sheets, Modals, Tabs, Navigation, Menus, Popovers, Toasts, Alerts, Loading skeletons, Empty states, Error states, Confirmation dialogs.

In M0 only `ScaffoldScreen` and `ThemeToggle` exist (`apps/mobile/src/components/`). All five tab screens are labelled scaffolding, not features.

## 5. Interaction quality

Motion should communicate navigation, state changes, loading, expansion, branch relationships and confirmation. Animations must respect reduced-motion preferences (`UserPreference.reducedMotion`, Reanimated + `AccessibilityInfo`) and must not make the app feel slow. Avoid unnecessary animations and heavy screens.

## 6. Styling approach

Design-token-driven `StyleSheet` in M0–M2 (decision D-13). NativeWind is re-evaluated in M3 when the component system grows. No NativeWind is used in M0.

## 7. Accessibility

Every interactive element labelled; dynamic type respected; contrast checked against tokens; reduced-motion respected; minimum touch target 44 points; body text never below 14 points. See `docs/PRD.md` §9.
