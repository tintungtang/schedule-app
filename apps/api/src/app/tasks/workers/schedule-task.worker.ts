import { Injectable } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';

import { SchedulerEngineService } from './scheduler-engine.service';

@Injectable()
export class ScheduleTaskWorker {
  constructor(private readonly schedulerEngine: SchedulerEngineService) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async handleDueTasks() {
    await this.schedulerEngine.runDueTasks();
  }
}
