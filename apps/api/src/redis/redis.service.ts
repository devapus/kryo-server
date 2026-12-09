/**
 * Redis service.
 *
 * One shared ioredis client for cache and ephemeral state (spec §12.4).
 * PostgreSQL remains the only durable store; nothing in Redis is treated
 * as a source of truth. BullMQ uses its own connection (see the queue
 * module) because BullMQ requires `maxRetriesPerRequest: null`, which is
 * not appropriate for this general-purpose client.
 */
import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';
import type { AppConfig } from '../config/app.config';

@Injectable()
export class RedisService implements OnModuleDestroy {
  private readonly logger = new Logger(RedisService.name);
  private readonly client: Redis;

  constructor(configService: ConfigService<AppConfig>) {
    this.client = new Redis(configService.getOrThrow('REDIS_URL', { infer: true }), {
      lazyConnect: true,
      maxRetriesPerRequest: 3,
      enableReadyCheck: true,
    });
    this.client.on('error', (error: Error) => {
      this.logger.error(`Redis client error: ${error.message}`);
    });
  }

  /** Returns 'PONG' when Redis answers, or throws on timeout/failure. */
  async ping(): Promise<'PONG'> {
    const result = await this.client.ping();
    if (result !== 'PONG') {
      throw new Error(`Unexpected Redis PING response: ${result}`);
    }
    return result;
  }

  /** Exposes the underlying client for modules that need raw commands. */
  getClient(): Redis {
    return this.client;
  }

  async onModuleDestroy(): Promise<void> {
    this.client.disconnect();
  }
}
