import { ScheduleTask, TaskStatus, TaskType } from '@prisma/client';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';

const { sendMailMock } = vi.hoisted(() => ({
  sendMailMock: vi.fn(),
}));

vi.mock('nodemailer', () => ({
  createTransport: vi.fn(() => ({
    sendMail: sendMailMock,
  })),
}));

import { EmailTaskHandler } from './email-task.handler';
import { FileImportTaskHandler } from './file-import-task.handler';
import { FileReadTaskHandler } from './file-read-task.handler';
import { FormFillTaskHandler } from './form-fill-task.handler';

const context = {
  correlationId: 'correlation-id',
  executionId: 'execution-id',
};

function createTask(type: TaskType, payload: unknown): ScheduleTask {
  const now = new Date();

  return {
    id: 'task-id',
    type,
    status: TaskStatus.RUNNING,
    payload,
    scheduleAt: null,
    cronExpr: null,
    idempotencyKey: null,
    retryCount: 0,
    maxRetry: 3,
    retryDelaySeconds: 60,
    timeoutSeconds: 300,
    createdAt: now,
    updatedAt: now,
  } as ScheduleTask;
}

describe('task handlers', () => {
  let tempDir: string;

  beforeEach(async () => {
    tempDir = join(tmpdir(), `schedule-task-handlers-${Date.now()}`);
    sendMailMock.mockResolvedValue({ messageId: 'message-id' });
    await mkdir(tempDir, { recursive: true });
  });

  afterEach(async () => {
    await rm(tempDir, { force: true, recursive: true });
  });

  describe('FileReadTaskHandler', () => {
    it('reads file metadata and preview', async () => {
      const filePath = join(tempDir, 'input.txt');
      await writeFile(filePath, 'one\ntwo\nthree\n', 'utf8');

      const result = await new FileReadTaskHandler().execute(
        createTask(TaskType.FILE_READ, { filePath }),
        context,
      );

      expect(result.result).toEqual({
        fileName: 'input.txt',
        size: 14,
        lineCount: 3,
        preview: 'one\ntwo\nthree\n',
      });
    });

    it('validates filePath', async () => {
      await expect(
        new FileReadTaskHandler().execute(
          createTask(TaskType.FILE_READ, { filePath: '' }),
          context,
        ),
      ).rejects.toThrow('filePath must be a non-empty string');
    });
  });

  describe('FileImportTaskHandler', () => {
    it('counts readable and failed files', async () => {
      const readableFile = join(tempDir, 'a.csv');
      const missingFile = join(tempDir, 'b.csv');
      await writeFile(readableFile, 'id,name\n1,Tin', 'utf8');

      const result = await new FileImportTaskHandler().execute(
        createTask(TaskType.FILE_IMPORT, {
          files: [readableFile, missingFile],
        }),
        context,
      );

      expect(result.result).toMatchObject({
        totalFiles: 2,
        success: 1,
        failed: 1,
      });
      expect(result.result).toHaveProperty('errors');
      expect((result.result as { errors: unknown[] }).errors).toHaveLength(1);
    });

    it('validates files', async () => {
      await expect(
        new FileImportTaskHandler().execute(
          createTask(TaskType.FILE_IMPORT, { files: [] }),
          context,
        ),
      ).rejects.toThrow('files must include at least one path');
    });
  });

  describe('FormFillTaskHandler', () => {
    it('fills placeholders from data', async () => {
      const result = await new FormFillTaskHandler().execute(
        createTask(TaskType.FORM_FILL, {
          template:
            'Hello {{name}}, your order is {{ orderId }}. Paid: {{ paid }}. Count: {{ count }}.',
          data: {
            name: 'Tin',
            orderId: 'ORD001',
            paid: true,
            count: 2,
          },
        }),
        context,
      );

      expect(result.result).toEqual({
        output: 'Hello Tin, your order is ORD001. Paid: true. Count: 2.',
      });
    });

    it('validates missing placeholder data', async () => {
      await expect(
        new FormFillTaskHandler().execute(
          createTask(TaskType.FORM_FILL, {
            template: 'Hello {{name}}',
            data: {},
          }),
          context,
        ),
      ).rejects.toThrow('data is missing "name"');
    });

    it('rejects object placeholder values', async () => {
      await expect(
        new FormFillTaskHandler().execute(
          createTask(TaskType.FORM_FILL, {
            template: 'Hello {{name}}',
            data: { name: { first: 'Tin' } },
          }),
          context,
        ),
      ).rejects.toThrow('data.name must be a string, number, or boolean');
    });
  });

  describe('EmailTaskHandler', () => {
    it('validates and sends email through SMTP', async () => {
      const result = await new EmailTaskHandler({
        get: (_key: string, fallback?: string) => fallback,
      } as never).execute(
        createTask(TaskType.EMAIL, {
          to: ['test@example.com'],
          subject: 'Scheduled email',
          body: 'Hello',
        }),
        context,
      );

      expect(result.result).toEqual({
        sent: true,
        recipients: ['test@example.com'],
        messageId: 'message-id',
      });
      expect(sendMailMock).toHaveBeenCalledWith({
        from: 'noreply@schedule-app.local',
        to: ['test@example.com'],
        subject: 'Scheduled email',
        text: 'Hello',
        headers: {
          'X-Correlation-Id': 'correlation-id',
          'X-Task-Execution-Id': 'execution-id',
        },
      });
    });

    it('validates recipients', async () => {
      await expect(
        new EmailTaskHandler({
          get: (_key: string, fallback?: string) => fallback,
        } as never).execute(
          createTask(TaskType.EMAIL, {
            to: ['not-an-email'],
            subject: 'Scheduled email',
            body: 'Hello',
          }),
          context,
        ),
      ).rejects.toThrow('to[0] must be a valid email address');
    });
  });
});
