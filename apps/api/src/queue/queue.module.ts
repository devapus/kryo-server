import { Module } from '@nestjs/common';
import { QueueService } from './queue.service';

/** Background-job infrastructure. Domain job types are added per milestone. */
@Module({
  providers: [QueueService],
  exports: [QueueService],
})
export class QueueModule {}
