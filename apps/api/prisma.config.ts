/**
 * Prisma configuration (Prisma 7).
 *
 * The datasource URL lives here — not in `schema.prisma` — and is read from
 * the environment, so no credential is ever committed. Migrations live
 * under `prisma/migrations` and are applied with `prisma migrate dev`
 * locally and `prisma migrate deploy` in staging/production.
 */
import { defineConfig, env } from 'prisma/config';

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: {
    path: 'prisma/migrations',
  },
  datasource: {
    url: env('DATABASE_URL'),
    // Shadow database, used only by `prisma migrate diff --from-migrations`
    // (the CI "Validate migrations" step and local validation). Optional on
    // purpose: every other Prisma command works without it, and the diff
    // command fails with a clear error when it is missing.
    ...(process.env.SHADOW_DATABASE_URL ? { shadowDatabaseUrl: env('SHADOW_DATABASE_URL') } : {}),
  },
});
