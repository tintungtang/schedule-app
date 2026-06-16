import { Injectable } from '@nestjs/common';
import { ScheduleTask, TaskType } from '@prisma/client';

import {
  TaskHandler,
  TaskHandlerContext,
  TaskHandlerResult,
} from './task-handler.types';

interface EmailPayload {
  to: string[];
  subject: string;
  body: string;
}

@Injectable()
export class EmailTaskHandler implements TaskHandler {
  readonly type = TaskType.EMAIL;
  private readonly emailPattern = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

  async execute(
    task: ScheduleTask,
    context: TaskHandlerContext,
  ): Promise<TaskHandlerResult> {
    void context;

    const payload = this.validatePayload(task.payload);

    return {
      result: {
        sent: true,
        recipients: payload.to,
      },
    };
  }

  private validatePayload(payload: unknown): EmailPayload {
    if (!this.isRecord(payload)) {
      throw new Error('Invalid EMAIL payload: payload must be an object.');
    }

    if (!Array.isArray(payload.to)) {
      throw new Error('Invalid EMAIL payload: to must be an array.');
    }

    if (payload.to.length === 0) {
      throw new Error(
        'Invalid EMAIL payload: to must include at least one recipient.',
      );
    }

    const to = payload.to.map((recipient, index) => {
      if (
        typeof recipient !== 'string' ||
        !this.emailPattern.test(recipient)
      ) {
        throw new Error(
          `Invalid EMAIL payload: to[${index}] must be a valid email address.`,
        );
      }

      return recipient;
    });

    if (typeof payload.subject !== 'string') {
      throw new Error('Invalid EMAIL payload: subject must be a string.');
    }

    if (typeof payload.body !== 'string') {
      throw new Error('Invalid EMAIL payload: body must be a string.');
    }

    return { to, subject: payload.subject, body: payload.body };
  }

  private isRecord(value: unknown): value is Record<string, unknown> {
    return typeof value === 'object' && value !== null && !Array.isArray(value);
  }
}
