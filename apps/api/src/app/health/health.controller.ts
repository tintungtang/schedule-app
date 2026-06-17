import { Controller, Get, Inject } from '@nestjs/common';
import { ApiOkResponse, ApiTags } from '@nestjs/swagger';

import { HealthResponseDto, ReadyResponseDto } from './dto/health-response.dto';
import { HealthService } from './health.service';

@ApiTags('health')
@Controller()
export class HealthController {
  constructor(
    @Inject(HealthService) private readonly healthService: HealthService,
  ) {}

  @Get('health')
  @ApiOkResponse({
    description: 'Application process is running.',
    type: HealthResponseDto,
  })
  health() {
    return this.healthService.health();
  }

  @Get('ready')
  @ApiOkResponse({
    description: 'Application dependencies are reachable.',
    type: ReadyResponseDto,
  })
  ready() {
    return this.healthService.ready();
  }
}
