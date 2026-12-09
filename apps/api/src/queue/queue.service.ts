/**
 * Background queue (BullMQ + Redis, spec §12.6).
 *
 * M0 proves the infrastructure, not a product feature: one queue
 * (`default`), one worker, and one test job type (`ping`) that returns
 * immediately. No M0 code path enqueues a job on its own; the e2e test
 * enqueues a `ping` job and waits for it to complete.
 *
 * Job contract for every future job type:
 * - retries with exponential backoff, a bounded attempt count;
 * - an idempotency key (`jobId`) so a retried enqueue does not create a
 *   duplicate job;
 * - no expensive work inside request handlers — enqueue and return.
 */
import { Injectable, Logger, OnModuleDestroy, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Queue, QueueEvents, Worker } from 'bullmq';
import type { Job } from 'bullmq';
import IORedis from 'ioredis';
import type { AppConfig } from '../config/app.config';

export const DEFAULT_QUEUE_NAME = 'default' as const;

/** Payload of the M0 test job. Real job payloads are defined per domain. */
export interface PingJobData {
  enqueuedAt: string;
}

export interface PingJobResult {
  pong: true;
  processedAt: string;
}

@Injectable()
export class QueueService implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(QueueService.name);
  // BullMQ needs a separate Redis connection per role: the queue client, the
  // worker (which issues blocking reads), and the event stream must never
  // share one connection, or the worker's blocking read would stall the rest.
  private readonly queueConnection: IORedis;
  private readonly workerConnection: IORedis;
  private readonly eventsConnection: IORedis;
  private readonly queue: Queue<PingJobData, PingJobResult>;
  private readonly queueEvents: QueueEvents;
  private worker: Worker<PingJobData, PingJobResult> | null = null;

  constructor(configService: ConfigService<AppConfig>) {
    // BullMQ requires maxRetriesPerRequest: null on its connections, so it
    // gets dedicated clients rather than sharing the RedisService client.
    const redisUrl = configService.getOrThrow('REDIS_URL', { infer: true });
    this.queueConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.workerConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.eventsConnection = new IORedis(redisUrl, { maxRetriesPerRequest: null });
    this.queue = new Queue<PingJobData, PingJobResult>(DEFAULT_QUEUE_NAME, {
      connection: this.queueConnection,
      defaultJobOptions: {
        attempts: 3,
        backoff: { type: 'exponential', delay: 1000 },
        removeOnComplete: { count: 100 },
        removeOnFail: { count: 100 },
      },
    });
    this.queueEvents = new QueueEvents(DEFAULT_QUEUE_NAME, {
      connection: this.eventsConnection,
    });
  }

  async onModuleInit(): Promise<void> {
    this.worker = new Worker<PingJobData, PingJobResult>(
      DEFAULT_QUEUE_NAME,
      async (job: Job<PingJobData, PingJobResult>): Promise<PingJobResult> => {
        if (job.name !== 'ping') {
          throw new Error(`Unknown job type: ${job.name}`);
        }
        return { pong: true, processedAt: new Date().toISOString() };
      },
      { connection: this.workerConnection, concurrency: 5 },
    );
    this.worker.on('failed', (job: Job<PingJobData, PingJobResult> | undefined, error: Error) => {
      this.logger.error(`Job ${job?.id ?? 'unknown'} failed: ${error.message}`);
    });
    this.logger.log(`BullMQ worker started for queue "${DEFAULT_QUEUE_NAME}"`);
  }

  /**
   * Enqueues a test `ping` job. `idempotencyKey` becomes the BullMQ job id,
   * so enqueueing twice with the same key creates one job, not two.
   */
  async enqueuePing(idempotencyKey: string): Promise<string> {
    const job = await this.queue.add(
      'ping',
      { enqueuedAt: new Date().toISOString() },
      { jobId: idempotencyKey },
    );
    return String(job.id);
  }

  /** Waits for a job to finish and returns its result. Used by tests. */
  async waitForPing(jobId: string): Promise<PingJobResult> {
    const job = await this.queue.getJob(jobId);
    if (!job) {
      throw new Error(`Job ${jobId} not found`);
    }
    return job.waitUntilFinished(this.queueEvents, 10_000);
  }

  async onModuleDestroy(): Promise<void> {
    if (this.worker) {
      await this.worker.close();
    }
    await this.queueEvents.close();
    await this.queue.close();
    this.queueConnection.disconnect();
    this.workerConnection.disconnect();
    this.eventsConnection.disconnect();
  }
}
