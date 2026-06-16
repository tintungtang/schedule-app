import { Inject, Injectable, Logger } from '@nestjs/common';
import { ExecutionStatus, Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';

import { TaskHandlerRegistry } from '../handlers/task-handler.registry';
import { ScheduleTaskRepository } from '../repositories/schedule-task.repository';

@Injectable()
export class SchedulerEngineService {
  private readonly logger = new Logger(SchedulerEngineService.name);
  private readonly batchSize = 10;

  constructor(
    @Inject(ScheduleTaskRepository)
    private readonly scheduleTaskRepository: ScheduleTaskRepository,
    @Inject(TaskHandlerRegistry)
    private readonly taskHandlerRegistry: TaskHandlerRegistry,
  ) {}

  async runDueTasks() {
    const schedulerCorrelationId = randomUUID();
    let claimedTasks: Awaited<
      ReturnType<ScheduleTaskRepository['claimDueTasks']>
    >;

    try {
      await this.scheduleTaskRepository.promoteDueRetryingTasks();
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
      const { result } = await this.withTimeout(
        handler.execute(task, {
          executionId,
          correlationId,
        }),
        task.timeoutSeconds,
      );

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
          executionStatus:
            error instanceof TaskTimeoutError
              ? ExecutionStatus.TIMED_OUT
              : ExecutionStatus.FAILED,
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

  private withTimeout<T>(promise: Promise<T>, timeoutSeconds: number) {
    let timeout: NodeJS.Timeout;

    const timeoutPromise = new Promise<never>((_, reject) => {
      timeout = setTimeout(() => {
        reject(new TaskTimeoutError(timeoutSeconds));
      }, timeoutSeconds * 1000);
    });

    return Promise.race([promise, timeoutPromise]).finally(() => {
      clearTimeout(timeout);
    });
  }
}

class TaskTimeoutError extends Error {
  constructor(timeoutSeconds: number) {
    super(`Task execution exceeded timeout of ${timeoutSeconds} seconds.`);
    this.name = 'TaskTimeoutError';
  }
}
