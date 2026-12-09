/**
 * Health checks (spec §12.2, §26.5; plan B3).
 *
 * Two probes with different meanings:
 * - Liveness (`GET /health`): the process is running. It checks nothing
 *   else, so an orchestrator can restart a wedged process without waiting
 *   on a database.
 * - Readiness (`GET /health/ready`): the process can serve traffic. It
 *   runs a real `SELECT 1` against PostgreSQL and a real `PING` against
 *   Redis, measures each, and reports 503 when any dependency is down.
 *   A successful WebSocket or HTTP send is never treated as proof that a
 *   dependency is healthy; only the round-trip to the dependency counts.
 */
import { Injectable } from '@nestjs/common';
import type { DependencyHealth, HealthResponse, ReadinessResponse } from '@kyro/types';
import { PrismaService } from '../database/prisma.service';
import { RedisService } from '../redis/redis.service';
import { ReadinessNotReadyException } from './readiness.exception';

const API_VERSION = '0.1.0';

@Injectable()
export class HealthService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly redis: RedisService,
  ) {}

  getLiveness(): HealthResponse {
    return {
      status: 'ok',
      service: 'kyro-api',
      version: API_VERSION,
      uptimeSeconds: Math.floor(process.uptime()),
    };
  }

  async getReadiness(): Promise<ReadinessResponse> {
    const [database, redis] = await Promise.all([this.checkDatabase(), this.checkRedis()]);
    const ready = database.status === 'up' && redis.status === 'up';
    const readiness: ReadinessResponse = {
      status: ready ? 'ready' : 'not_ready',
      checks: { database, redis },
    };
    if (!ready) {
      throw new ReadinessNotReadyException(readiness);
    }
    return readiness;
  }

  private async checkDatabase(): Promise<DependencyHealth> {
    const startedAt = Date.now();
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return { status: 'up', latencyMs: Date.now() - startedAt };
    } catch (error) {
      return {
        status: 'down',
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'Database check failed',
      };
    }
  }

  private async checkRedis(): Promise<DependencyHealth> {
    const startedAt = Date.now();
    try {
      await this.redis.ping();
      return { status: 'up', latencyMs: Date.now() - startedAt };
    } catch (error) {
      return {
        status: 'down',
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : 'Redis check failed',
      };
    }
  }
}
