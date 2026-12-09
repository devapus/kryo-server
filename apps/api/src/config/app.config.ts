/**
 * Application configuration.
 *
 * All environment variables are validated once at boot with Zod
 * (spec §12.2: centralised configuration; plan B2). The application fails
 * fast with a clear message when a required variable is missing, instead of
 * failing later with an obscure database or Redis error.
 *
 * Rules:
 * - DATABASE_URL is always required.
 * - JWT secrets must be real values in production; in development and test
 *   a placeholder is allowed and a warning is logged.
 * - CORS_ORIGINS is an allow-list; a wildcard is never accepted.
 */
import { z } from 'zod';

export const appConfigSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().min(1).max(65535).default(3000),
  DATABASE_URL: z
    .string({ error: 'DATABASE_URL is required (see .env.example)' })
    .min(1, 'DATABASE_URL is required (see .env.example)')
    .refine((value) => value.startsWith('postgresql://') || value.startsWith('postgres://'), {
      message: 'DATABASE_URL must be a PostgreSQL connection string',
    }),
  REDIS_URL: z.string().default('redis://localhost:6379'),
  CORS_ORIGINS: z
    .string()
    .default('http://localhost:8081,http://localhost:3000')
    .transform((value) =>
      value
        .split(',')
        .map((origin) => origin.trim())
        .filter(Boolean),
    )
    .refine((origins) => origins.length > 0, {
      message: 'CORS_ORIGINS must list at least one allowed origin',
    })
    .refine((origins) => !origins.includes('*'), {
      message: 'CORS_ORIGINS must not contain a wildcard',
    }),
  JWT_ACCESS_SECRET: z.string().default('change-me-local-only-access-secret'),
  JWT_REFRESH_SECRET: z.string().default('change-me-local-only-refresh-secret'),
  SEED_DEVELOPMENT: z
    .string()
    .optional()
    .transform((value) => value === 'true'),
});

export type AppConfig = z.infer<typeof appConfigSchema>;

const PLACEHOLDER_SECRETS = new Set([
  'change-me-local-only-access-secret',
  'change-me-local-only-refresh-secret',
]);

/**
 * Validates raw environment variables and returns the typed configuration.
 * Throws a single readable error listing every problem, so a misconfigured
 * deploy fails at boot instead of halfway through a request.
 */
export function validateAppConfig(env: Record<string, string | undefined>): AppConfig {
  const parsed = appConfigSchema.safeParse(env);
  if (!parsed.success) {
    const problems = parsed.error.issues
      .map((issue) => `${issue.path.join('.')}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid application configuration: ${problems}`);
  }
  const config = parsed.data;
  if (
    config.NODE_ENV === 'production' &&
    (PLACEHOLDER_SECRETS.has(config.JWT_ACCESS_SECRET) ||
      PLACEHOLDER_SECRETS.has(config.JWT_REFRESH_SECRET))
  ) {
    throw new Error(
      'Invalid application configuration: JWT_ACCESS_SECRET and JWT_REFRESH_SECRET must be real, generated secrets in production.',
    );
  }
  return config;
}
