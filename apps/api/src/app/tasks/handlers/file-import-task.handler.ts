import { Injectable } from '@nestjs/common';
import { ScheduleTask, TaskType } from '@prisma/client';
import { access, constants } from 'node:fs/promises';

import {
  TaskHandler,
  TaskHandlerContext,
  TaskHandlerResult,
} from './task-handler.types';

interface FileImportPayload {
  files: string[];
}

@Injectable()
export class FileImportTaskHandler implements TaskHandler {
  readonly type = TaskType.FILE_IMPORT;

  async execute(
    task: ScheduleTask,
    context: TaskHandlerContext,
  ): Promise<TaskHandlerResult> {
    void context;

    const payload = this.validatePayload(task.payload);
    const errors: Array<{ filePath: string; message: string }> = [];

    await Promise.all(
      payload.files.map(async (filePath) => {
        try {
          await access(filePath, constants.R_OK);
        } catch (error) {
          errors.push({
            filePath,
            message:
              error instanceof Error ? error.message : 'File is not readable.',
          });
        }
      }),
    );

    const totalFiles = payload.files.length;
    const failed = errors.length;

    return {
      result: {
        totalFiles,
        success: totalFiles - failed,
        failed,
        errors,
      },
    };
  }

  private validatePayload(payload: unknown): FileImportPayload {
    if (!this.isRecord(payload)) {
      throw new Error(
        'Invalid FILE_IMPORT payload: payload must be an object.',
      );
    }

    if (!Array.isArray(payload.files)) {
      throw new Error('Invalid FILE_IMPORT payload: files must be an array.');
    }

    if (payload.files.length === 0) {
      throw new Error(
        'Invalid FILE_IMPORT payload: files must include at least one path.',
      );
    }

    const files = payload.files.map((filePath, index) => {
      if (typeof filePath !== 'string' || filePath.trim().length === 0) {
        throw new Error(
          `Invalid FILE_IMPORT payload: files[${index}] must be a non-empty string.`,
        );
      }

      return filePath;
    });

    return { files };
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
