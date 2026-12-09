import { Controller, Get } from '@nestjs/common';
import { ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import type { ApiInfoResponse, HealthResponse, ReadinessResponse } from '@kyro/types';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get('health')
  @ApiOperation({ summary: 'Liveness probe — the process is running.' })
  @ApiResponse({ status: 200, description: 'Service is alive.' })
  getHealth(): HealthResponse {
    return this.healthService.getLiveness();
  }

  @Get('health/ready')
  @ApiOperation({
    summary: 'Readiness probe — PostgreSQL and Redis are reachable.',
    description:
      'Returns 200 when every dependency is up, and 503 with per-dependency status when any is down.',
  })
  @ApiResponse({ status: 200, description: 'Service is ready to serve traffic.' })
  @ApiResponse({ status: 503, description: 'At least one dependency is down.' })
  getReadiness(): Promise<ReadinessResponse> {
    return this.healthService.getReadiness();
  }
}

@ApiTags('api')
@Controller('api/v1')
export class ApiInfoController {
  @Get()
  @ApiOperation({ summary: 'API information: name, version and documentation location.' })
  @ApiResponse({ status: 200, description: 'API information.' })
  getInfo(): ApiInfoResponse {
    return {
      name: 'Kyro API',
      version: 'v1',
      status: 'ok',
      docs: '/docs',
    };
  }
}
