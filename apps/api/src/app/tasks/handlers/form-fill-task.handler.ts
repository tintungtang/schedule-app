import { Injectable } from '@nestjs/common';
import { ScheduleTask, TaskType } from '@prisma/client';

import {
  TaskHandler,
  TaskHandlerContext,
  TaskHandlerResult,
} from './task-handler.types';

interface FormFillPayload {
  template: string;
  data: Record<string, unknown>;
}

@Injectable()
export class FormFillTaskHandler implements TaskHandler {
  readonly type = TaskType.FORM_FILL;
  private readonly placeholderPattern = /\{\{\s*([A-Za-z0-9_.-]+)\s*\}\}/g;

  async execute(
    task: ScheduleTask,
    context: TaskHandlerContext,
  ): Promise<TaskHandlerResult> {
    void context;

    const payload = this.validatePayload(task.payload);
    const output = payload.template.replace(
      this.placeholderPattern,
      (_match, key: string) => {
        if (!Object.prototype.hasOwnProperty.call(payload.data, key)) {
          throw new Error(
            `Invalid FORM_FILL payload: data is missing "${key}".`,
          );
        }

        const value = payload.data[key];

        if (value === null || typeof value === 'object') {
          throw new Error(
            `Invalid FORM_FILL payload: data.${key} must be a string, number, or boolean.`,
          );
        }

        return String(value);
      },
    );

    return {
      result: {
        output,
      },
    };
  }

  private validatePayload(payload: unknown): FormFillPayload {
    if (!this.isRecord(payload)) {
      throw new Error('Invalid FORM_FILL payload: payload must be an object.');
    }

    if (typeof payload.template !== 'string') {
      throw new Error('Invalid FORM_FILL payload: template must be a string.');
    }

    if (!this.isRecord(payload.data)) {
      throw new Error('Invalid FORM_FILL payload: data must be an object.');
    }

    return { template: payload.template, data: payload.data };
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
