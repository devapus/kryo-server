import { Global, Module } from '@nestjs/common';
import { RedisService } from './redis.service';

/**
 * Cache module. Global for the same reason as the database module: one
 * Redis, used by many domains, with no domain logic of its own.
 */
@Global()
@Module({
  providers: [RedisService],
  exports: [RedisService],
})
export class RedisModule {}
