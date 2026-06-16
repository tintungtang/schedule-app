import { Injectable } from '@nestjs/common';
import { ScheduleTask, TaskType } from '@prisma/client';

import {
  TaskHandler,
  TaskHandlerContext,
  TaskHandlerResult,
} from './task-handler.types';

@Injectable()
export class EmailTaskHandler implements TaskHandler {
  readonly type = TaskType.EMAIL;

  async execute(
    task: ScheduleTask,
    context: TaskHandlerContext,
  ): Promise<TaskHandlerResult> {
    return {
      result: {
        handledBy: this.type,
        taskId: task.id,
        correlationId: context.correlationId,
        payload: task.payload,
      },
    };
  }
}
