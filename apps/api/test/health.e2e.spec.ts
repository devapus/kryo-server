/**
 * HTTP integration tests for the health endpoints (plan B3, G4).
 *
 * These run against the real PostgreSQL and Redis services, so they prove
 * the readiness probe does a genuine round-trip to each dependency — not a
 * stubbed one. The 503 case is covered by overriding the HealthService
 * with a failing double: stopping the real database mid-suite would make
 * the remaining tests flaky, and the live 503 check is done separately
 * with curl while Redis is stopped (see docs/API.md).
 */
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import type { NestFastifyApplication } from '@nestjs/platform-fastify';
import { HealthService } from '../src/health/health.service';
import { ReadinessNotReadyException } from '../src/health/readiness.exception';
import { QueueService } from '../src/queue/queue.service';
import { createTestApp } from './test-app';

describe('Health endpoints (integration)', () => {
  let app: NestFastifyApplication;

  beforeAll(async () => {
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
  });

  it('GET /health returns 200 with the success envelope and a request id', async () => {
    const response = await request(app.getHttpServer()).get('/health').expect(200);
    expect(response.body.data.status).toBe('ok');
    expect(response.body.data.service).toBe('kyro-api');
    expect(typeof response.body.meta.requestId).toBe('string');
    expect(response.headers['x-request-id']).toBe(response.body.meta.requestId);
  });

  it('GET /health/ready returns 200 with both dependencies up', async () => {
    const response = await request(app.getHttpServer()).get('/health/ready').expect(200);
    expect(response.body.data.status).toBe('ready');
    expect(response.body.data.checks.database.status).toBe('up');
    expect(response.body.data.checks.redis.status).toBe('up');
  });

  it('GET /api/v1 returns API information', async () => {
    const response = await request(app.getHttpServer()).get('/api/v1').expect(200);
    expect(response.body.data).toEqual({
      name: 'Kyro API',
      version: 'v1',
      status: 'ok',
      docs: '/docs',
    });
  });

  it('GET /health/ready returns 503 with per-dependency status when a dependency is down', async () => {
    const failingApp = await createTestApp((builder) => {
      const failingHealth = {
        getLiveness: () => ({
          status: 'ok' as const,
          service: 'kyro-api',
          version: '0.1.0',
          uptimeSeconds: 0,
        }),
        getReadiness: () => {
          throw new ReadinessNotReadyException({
            status: 'not_ready',
            checks: {
              database: { status: 'down', error: 'connection refused' },
              redis: { status: 'up' },
            },
          });
        },
      };
      builder.overrideProvider(HealthService).useValue(failingHealth);
    });
    try {
      const response = await request(failingApp.getHttpServer()).get('/health/ready').expect(503);
      expect(response.body.data.status).toBe('not_ready');
      expect(response.body.data.checks.database.status).toBe('down');
      expect(response.body.data.checks.redis.status).toBe('up');
    } finally {
      await failingApp.close();
    }
  });

  it('GET /unknown returns the 404 error envelope', async () => {
    const response = await request(app.getHttpServer()).get('/unknown').expect(404);
    expect(response.body.error.code).toBe('NOT_FOUND');
    expect(typeof response.body.error.requestId).toBe('string');
  });

  it('BullMQ: a ping job enqueued with an idempotency key completes exactly once', async () => {
    const queueService = app.get(QueueService);
    const key = `m0-ping-${Date.now()}`;
    const firstId = await queueService.enqueuePing(key);
    const secondId = await queueService.enqueuePing(key);
    // Same idempotency key: BullMQ returns the existing job instead of
    // creating a duplicate.
    expect(secondId).toBe(firstId);
    const result = await queueService.waitForPing(firstId);
    expect(result.pong).toBe(true);
  });
});
