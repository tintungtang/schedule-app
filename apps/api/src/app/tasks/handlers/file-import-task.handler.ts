import { Injectable } from '@nestjs/common';
import { ScheduleTask, TaskType } from '@prisma/client';

import {
  TaskHandler,
  TaskHandlerContext,
  TaskHandlerResult,
} from './task-handler.types';

@Injectable()
export class FileImportTaskHandler implements TaskHandler {
  readonly type = TaskType.FILE_IMPORT;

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
