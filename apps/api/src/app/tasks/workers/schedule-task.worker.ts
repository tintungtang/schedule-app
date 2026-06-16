import { Inject, Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { randomUUID } from 'node:crypto';

import { SchedulerEngineService } from './scheduler-engine.service';

@Injectable()
export class ScheduleTaskWorker {
  private readonly logger = new Logger(ScheduleTaskWorker.name);

  constructor(
    @Inject(SchedulerEngineService)
    private readonly schedulerEngine: SchedulerEngineService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleDueTasks() {
    const correlationId = randomUUID();

    try {
      await this.schedulerEngine.runDueTasks();
    } catch (error) {
      this.logger.error({
        message: 'Unhandled scheduler task failure',
        correlationId,
        error:
          error instanceof Error ? error.message : 'Unknown scheduler error',
        ...(error instanceof Error ? { stack: error.stack } : {}),
      });
    }
  }
}
