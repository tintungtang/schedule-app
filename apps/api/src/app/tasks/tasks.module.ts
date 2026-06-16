import { Module } from '@nestjs/common';

import { EmailTaskHandler } from './handlers/email-task.handler';
import { FileImportTaskHandler } from './handlers/file-import-task.handler';
import { FileReadTaskHandler } from './handlers/file-read-task.handler';
import { FormFillTaskHandler } from './handlers/form-fill-task.handler';
import { TaskHandlerRegistry } from './handlers/task-handler.registry';
import { ScheduleTaskRepository } from './repositories/schedule-task.repository';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { SchedulerEngineService } from './workers/scheduler-engine.service';
import { ScheduleTaskWorker } from './workers/schedule-task.worker';

@Module({
  controllers: [TasksController],
  providers: [
    TasksService,
    ScheduleTaskRepository,
    FileReadTaskHandler,
    FileImportTaskHandler,
    FormFillTaskHandler,
    EmailTaskHandler,
    TaskHandlerRegistry,
    SchedulerEngineService,
    ScheduleTaskWorker,
  ],
})
export class TasksModule {}
