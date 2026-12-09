import { describe, expect, it, vi } from 'vitest';
import { HealthService } from './health.service';
import { ReadinessNotReadyException } from './readiness.exception';
import type { PrismaService } from '../database/prisma.service';
import type { RedisService } from '../redis/redis.service';

function buildService(overrides: { dbOk?: boolean; redisOk?: boolean }): HealthService {
  const prisma = {
    $queryRaw:
      overrides.dbOk === false
        ? vi.fn().mockRejectedValue(new Error('connection refused'))
        : vi.fn().mockResolvedValue([{ '?column?': 1 }]),
  } as unknown as PrismaService;
  const redis = {
    ping:
      overrides.redisOk === false
        ? vi.fn().mockRejectedValue(new Error('connection refused'))
        : vi.fn().mockResolvedValue('PONG' as const),
  } as unknown as RedisService;
  return new HealthService(prisma, redis);
}

describe('HealthService', () => {
  it('reports liveness without touching any dependency', () => {
    const service = buildService({});
    const liveness = service.getLiveness();
    expect(liveness.status).toBe('ok');
    expect(liveness.service).toBe('kyro-api');
    expect(liveness.uptimeSeconds).toBeGreaterThanOrEqual(0);
  });

  it('reports ready when PostgreSQL and Redis are both up', async () => {
    const service = buildService({});
    const readiness = await service.getReadiness();
    expect(readiness.status).toBe('ready');
    expect(readiness.checks.database.status).toBe('up');
    expect(readiness.checks.redis.status).toBe('up');
    expect(readiness.checks.database.latencyMs).toBeGreaterThanOrEqual(0);
  });

  it('throws a 503 readiness exception when PostgreSQL is down', async () => {
    const service = buildService({ dbOk: false });
    await expect(service.getReadiness()).rejects.toBeInstanceOf(ReadinessNotReadyException);
    try {
      await service.getReadiness();
    } catch (error) {
      const readinessError = error as ReadinessNotReadyException;
      expect(readinessError.readiness.status).toBe('not_ready');
      expect(readinessError.readiness.checks.database.status).toBe('down');
      expect(readinessError.readiness.checks.database.error).toMatch(/connection refused/);
      expect(readinessError.readiness.checks.redis.status).toBe('up');
    }
  });

  it('throws a 503 readiness exception when Redis is down', async () => {
    const service = buildService({ redisOk: false });
    try {
      await service.getReadiness();
      expect.unreachable('expected a readiness exception');
    } catch (error) {
      const readinessError = error as ReadinessNotReadyException;
      expect(readinessError.readiness.status).toBe('not_ready');
      expect(readinessError.readiness.checks.redis.status).toBe('down');
      expect(readinessError.readiness.checks.database.status).toBe('up');
    }
  });
});
