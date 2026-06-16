import { Prisma, ScheduleTask, TaskType } from '@prisma/client';

export interface TaskHandlerResult {
  result: Prisma.InputJsonValue;
}

export interface TaskHandler {
  readonly type: TaskType;
  execute(
    task: ScheduleTask,
    context: TaskHandlerContext,
  ): Promise<TaskHandlerResult>;
}

export interface TaskHandlerContext {
  correlationId: string;
  executionId: string;
}
