import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { TaskHandlerRegistry } from '../handlers/task-handler.registry';
import { ScheduleTaskRepository } from '../repositories/schedule-task.repository';

@Injectable()
export class SchedulerEngineService {
  private readonly logger = new Logger(SchedulerEngineService.name);
  private readonly batchSize = 10;

  constructor(
    private readonly scheduleTaskRepository: ScheduleTaskRepository,
    private readonly taskHandlerRegistry: TaskHandlerRegistry,
  ) {}

  async runDueTasks() {
    const claimedTasks = await this.scheduleTaskRepository.claimDueTasks(
      this.batchSize,
    );

    if (claimedTasks.length === 0) {
      return;
    }

    this.logger.log(`Claimed ${claimedTasks.length} schedule task(s).`);

    await Promise.all(
      claimedTasks.map(({ task, executionId, correlationId }) =>
        this.executeClaimedTask(task, executionId, correlationId),
      ),
    );
  }

  private async executeClaimedTask(
    task: Prisma.ScheduleTaskGetPayload<object>,
    executionId: string,
    correlationId: string,
  ) {
    try {
      const handler = this.taskHandlerRegistry.get(task.type);
      const { result } = await handler.execute(task, {
        executionId,
        correlationId,
      });

      await this.scheduleTaskRepository.completeExecution({
        taskId: task.id,
        executionId,
        correlationId,
        result,
      });
    } catch (error) {
      const errorMessage =
        error instanceof Error ? error.message : 'Unknown task execution error';

      this.logger.error(
        `Task ${task.id} execution ${executionId} failed: ${errorMessage}`,
      );

      await this.scheduleTaskRepository.failExecution({
        task,
        executionId,
        correlationId,
        errorCode: error instanceof Error ? error.name : 'TaskExecutionError',
        errorMessage,
      });
    }
  }
}
