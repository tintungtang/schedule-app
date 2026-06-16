import { Inject, Injectable } from '@nestjs/common';
import { TaskType } from '@prisma/client';

import { EmailTaskHandler } from './email-task.handler';
import { FileImportTaskHandler } from './file-import-task.handler';
import { FileReadTaskHandler } from './file-read-task.handler';
import { FormFillTaskHandler } from './form-fill-task.handler';
import { TaskHandler } from './task-handler.types';

@Injectable()
export class TaskHandlerRegistry {
  private readonly handlers: Map<TaskType, TaskHandler>;

  constructor(
    @Inject(FileReadTaskHandler)
    fileReadTaskHandler: FileReadTaskHandler,
    @Inject(FileImportTaskHandler)
    fileImportTaskHandler: FileImportTaskHandler,
    @Inject(FormFillTaskHandler)
    formFillTaskHandler: FormFillTaskHandler,
    @Inject(EmailTaskHandler)
    emailTaskHandler: EmailTaskHandler,
  ) {
    this.handlers = new Map(
      [
        fileReadTaskHandler,
        fileImportTaskHandler,
        formFillTaskHandler,
        emailTaskHandler,
      ].map((handler) => [handler.type, handler]),
    );
  }

  get(type: TaskType) {
    const handler = this.handlers.get(type);

    if (!handler) {
      throw new Error(`No task handler registered for ${type}.`);
    }

    return handler;
  }
}
