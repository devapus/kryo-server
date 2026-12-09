import { describe, expect, it } from 'vitest';
import { validateAppConfig } from './app.config';

const validEnv: Record<string, string> = {
  NODE_ENV: 'development',
  PORT: '3000',
  DATABASE_URL: 'postgresql://kyro:kyro@localhost:5432/kyro?schema=public',
  REDIS_URL: 'redis://localhost:6379',
  CORS_ORIGINS: 'http://localhost:8081,http://localhost:3000',
  JWT_ACCESS_SECRET: 'local-access-secret',
  JWT_REFRESH_SECRET: 'local-refresh-secret',
};

describe('validateAppConfig', () => {
  it('accepts a complete development environment', () => {
    const config = validateAppConfig(validEnv);
    expect(config.PORT).toBe(3000);
    expect(config.NODE_ENV).toBe('development');
    expect(config.CORS_ORIGINS).toEqual(['http://localhost:8081', 'http://localhost:3000']);
    expect(config.SEED_DEVELOPMENT).toBe(false);
  });

  it('fails fast when DATABASE_URL is absent', () => {
    const { DATABASE_URL: _removed, ...envWithoutDb } = validEnv;
    expect(() => validateAppConfig(envWithoutDb)).toThrow(/DATABASE_URL is required/);
  });

  it('fails fast when DATABASE_URL is not a PostgreSQL URL', () => {
    expect(() =>
      validateAppConfig({ ...validEnv, DATABASE_URL: 'mysql://localhost/kyro' }),
    ).toThrow(/PostgreSQL/);
  });

  it('rejects a wildcard CORS origin', () => {
    expect(() => validateAppConfig({ ...validEnv, CORS_ORIGINS: '*' })).toThrow(/wildcard/);
  });

  it('rejects placeholder JWT secrets in production', () => {
    expect(() =>
      validateAppConfig({
        ...validEnv,
        NODE_ENV: 'production',
        JWT_ACCESS_SECRET: 'change-me-local-only-access-secret',
      }),
    ).toThrow(/production/);
  });

  it('accepts real JWT secrets in production', () => {
    const config = validateAppConfig({
      ...validEnv,
      NODE_ENV: 'production',
      JWT_ACCESS_SECRET: 'a-real-generated-secret-with-enough-length-123',
      JWT_REFRESH_SECRET: 'another-real-generated-secret-with-length-456',
    });
    expect(config.NODE_ENV).toBe('production');
  });
});
