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
  },
});
