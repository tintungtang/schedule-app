import { Injectable, Logger } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';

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
    const schedulerCorrelationId = randomUUID();
    let claimedTasks: Awaited<
      ReturnType<ScheduleTaskRepository['claimDueTasks']>
    >;

    try {
      claimedTasks = await this.scheduleTaskRepository.claimDueTasks(
        this.batchSize,
      );
    } catch (error) {
      this.logger.error({
        message: 'Failed to claim due schedule tasks',
        correlationId: schedulerCorrelationId,
        error: this.resolveErrorMessage(error),
        ...(error instanceof Error ? { stack: error.stack } : {}),
      });

      return;
    }

    if (claimedTasks.length === 0) {
      return;
    }

    this.logger.log({
      message: 'Claimed schedule tasks',
      count: claimedTasks.length,
      correlationId: schedulerCorrelationId,
    });

    await Promise.allSettled(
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
      this.logger.log({
        message: 'Task execution started',
        taskId: task.id,
        taskType: task.type,
        executionId,
        correlationId,
      });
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
      this.logger.log({
        message: 'Task execution completed',
        taskId: task.id,
        taskType: task.type,
        executionId,
        correlationId,
      });
    } catch (error) {
      const errorMessage = this.resolveErrorMessage(error);

      this.logger.error({
        message: 'Task execution failed',
        taskId: task.id,
        taskType: task.type,
        executionId,
        correlationId,
        error: errorMessage,
        ...(error instanceof Error ? { stack: error.stack } : {}),
      });

      try {
        await this.scheduleTaskRepository.failExecution({
          task,
          executionId,
          correlationId,
          errorCode: error instanceof Error ? error.name : 'TaskExecutionError',
          errorMessage,
        });
      } catch (failurePersistenceError) {
        this.logger.error({
          message: 'Failed to persist task execution failure',
          taskId: task.id,
          taskType: task.type,
          executionId,
          correlationId,
          error: this.resolveErrorMessage(failurePersistenceError),
          ...(failurePersistenceError instanceof Error
            ? { stack: failurePersistenceError.stack }
            : {}),
        });
      }
    }
  }

  private resolveErrorMessage(error: unknown) {
    return error instanceof Error
      ? error.message
      : 'Unknown task execution error';
  }
}
