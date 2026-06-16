import { Injectable } from '@nestjs/common';
import { ScheduleTask, TaskType } from '@prisma/client';
import { readFile, stat } from 'node:fs/promises';
import { basename } from 'node:path';

import {
  TaskHandler,
  TaskHandlerContext,
  TaskHandlerResult,
} from './task-handler.types';

interface FileReadPayload {
  filePath: string;
}

@Injectable()
export class FileReadTaskHandler implements TaskHandler {
  readonly type = TaskType.FILE_READ;
  private readonly previewLength = 500;

  async execute(
    task: ScheduleTask,
    context: TaskHandlerContext,
  ): Promise<TaskHandlerResult> {
    void context;

    const payload = this.validatePayload(task.payload);
    const [fileStats, content] = await Promise.all([
      stat(payload.filePath),
      readFile(payload.filePath, 'utf8'),
    ]);

    return {
      result: {
        fileName: basename(payload.filePath),
        size: fileStats.size,
        lineCount: this.countLines(content),
        preview: content.slice(0, this.previewLength),
      },
    };
  }

  private validatePayload(payload: unknown): FileReadPayload {
    if (!this.isRecord(payload)) {
      throw new Error('Invalid FILE_READ payload: payload must be an object.');
    }

    if (
      typeof payload.filePath !== 'string' ||
      payload.filePath.trim().length === 0
    ) {
      throw new Error(
        'Invalid FILE_READ payload: filePath must be a non-empty string.',
      );
    }

    return { filePath: payload.filePath };
  }

  private countLines(content: string) {
    if (content.length === 0) {
      return 0;
    }

    const lines = content.split(/\r\n|\r|\n/);

    return lines.at(-1) === '' ? lines.length - 1 : lines.length;
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
