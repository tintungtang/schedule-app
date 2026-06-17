import { Inject, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { ScheduleTask, TaskType } from '@prisma/client';
import { createTransport } from 'nodemailer';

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

  constructor(@Inject(ConfigService) private readonly config: ConfigService) {}

  async execute(
    task: ScheduleTask,
    context: TaskHandlerContext,
  ): Promise<TaskHandlerResult> {
    const payload = this.validatePayload(task.payload);
    const transport = createTransport({
      host: this.config.get<string>('MAIL_HOST', 'localhost'),
      port: this.resolveMailPort(),
      secure: false,
    });
    const info = await transport.sendMail({
      from: this.config.get<string>(
        'MAIL_FROM',
        this.config.get<string>('SMTP_FROM', 'noreply@schedule-app.local'),
      ),
      to: payload.to,
      subject: payload.subject,
      text: payload.body,
      headers: {
        'X-Correlation-Id': context.correlationId,
        'X-Task-Execution-Id': context.executionId,
      },
    });

    return {
      result: {
        sent: true,
        recipients: payload.to,
        messageId: info.messageId,
      },
    };
  }

  private resolveMailPort(): number {
    const configuredPort =
      this.config.get<string>('MAIL_PORT') ?? this.config.get<string>('SMTP_PORT');
    const port = configuredPort === undefined ? 1025 : Number(configuredPort);

    if (!Number.isInteger(port) || port <= 0 || port > 65535) {
      throw new Error('MAIL_PORT or SMTP_PORT must be a valid TCP port number.');
    }

    return port;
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
      if (typeof recipient !== 'string' || !this.emailPattern.test(recipient)) {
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
