/**
 * Vitest configuration for unit tests.
 *
 * Test runner decision (ADR-005, provisional pending founder confirmation):
 * Vitest for unit tests, Supertest for HTTP integration tests. One runner
 * for unit tests across the whole monorepo; Jest is not used anywhere.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['src/**/*.spec.ts'],
    globals: false,
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json-summary'],
      include: ['src/**/*.ts'],
      exclude: ['src/**/*.spec.ts', 'src/main.ts', 'src/generated/**'],
    },
  },
});
