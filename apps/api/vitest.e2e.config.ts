/**
 * Vitest configuration for HTTP integration tests (Supertest).
 *
 * These tests boot the real NestJS application against the real PostgreSQL
 * and Redis services, so they require `DATABASE_URL` and `REDIS_URL` to
 * point at running local services. They are excluded from the default
 * `pnpm test` run and executed with `pnpm test:e2e`.
 */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    environment: 'node',
    include: ['test/**/*.spec.ts'],
    globals: false,
    testTimeout: 30_000,
    hookTimeout: 30_000,
  },
});
