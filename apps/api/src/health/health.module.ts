import { Module } from '@nestjs/common';
import { ApiInfoController, HealthController } from './health.controller';
import { HealthService } from './health.service';

@Module({
  controllers: [HealthController, ApiInfoController],
  providers: [HealthService],
})
export class HealthModule {}
