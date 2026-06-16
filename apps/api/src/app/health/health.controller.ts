import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { HealthService } from './health.service';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(
    @Inject(HealthService) private readonly healthService: HealthService,
  ) {}

  @Get('health')
  @ApiOkResponse({ description: 'Application process is running.' })
  health() {
    return this.healthService.health();
  }

  @Get('ready')
  @ApiOkResponse({ description: 'Application dependencies are reachable.' })
  ready() {
    return this.healthService.ready();
  }
}
