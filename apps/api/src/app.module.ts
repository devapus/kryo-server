/**
 * Root module — the modular monolith's composition root.
 *
 * Shared kernel modules (Config, Database, Redis, Queue, Health) are wired
 * here. Domain modules (Auth, Users, Posts, Loops, Weave, …) are added one
 * per milestone, following the dependency map in docs/ARCHITECTURE.md:
 * a module may only import modules below it, never above it, and never in
 * a cycle.
 */
import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateAppConfig } from './config/app.config';
import { DatabaseModule } from './database/database.module';
import { RedisModule } from './redis/redis.module';
import { QueueModule } from './queue/queue.module';
import { HealthModule } from './health/health.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateAppConfig,
    }),
    DatabaseModule,
    RedisModule,
    QueueModule,
    HealthModule,
  ],
})
export class AppModule {}
