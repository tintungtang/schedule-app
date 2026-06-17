import { INestApplication, Module, ValidationPipe } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { NestFactory } from '@nestjs/core';
import {
  ExecutionStatus,
  Prisma,
  ScheduleTask,
  TaskLogLevel,
  TaskStatus,
  TaskType,
} from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { mkdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';

import { EmailTaskHandler } from './handlers/email-task.handler';
import { FileImportTaskHandler } from './handlers/file-import-task.handler';
import { FileReadTaskHandler } from './handlers/file-read-task.handler';
import { FormFillTaskHandler } from './handlers/form-fill-task.handler';
import { TaskHandlerRegistry } from './handlers/task-handler.registry';
import { ScheduleTaskRepository } from './repositories/schedule-task.repository';
import { TasksController } from './tasks.controller';
import { TasksService } from './tasks.service';
import { SchedulerEngineService } from './workers/scheduler-engine.service';

describe('Tasks smoke API', () => {
  let app: INestApplication;
  let repository: InMemoryScheduleTaskRepository;
  let scheduler: SchedulerEngineService;
  let tempDir: string;

  beforeEach(async () => {
    tempDir = join(tmpdir(), `schedule-api-smoke-${randomUUID()}`);
    await mkdir(tempDir, { recursive: true });

    app = await NestFactory.create(TestTasksModule, {
      logger: false,
      abortOnError: false,
    });
    app.setGlobalPrefix('api');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();

    repository = app.get(
      ScheduleTaskRepository,
    ) as unknown as InMemoryScheduleTaskRepository;
    scheduler = app.get(SchedulerEngineService);
  });

  afterEach(async () => {
    await app?.close();
    await rm(tempDir, { force: true, recursive: true });
  });

  it('POST /api/schedules creates task', async () => {
    const response = await request(app.getHttpServer())
      .post('/api/schedules')
      .send({
        type: TaskType.EMAIL,
        payload: {
          to: ['test@example.com'],
          subject: 'Hello',
          body: 'World',
        },
        scheduleAt: '2026-06-16T12:00:00.000Z',
      })
      .expect(201);

    expect(response.body).toMatchObject({
      success: true,
      meta: { idempotentReplay: false },
      data: {
        type: TaskType.EMAIL,
        status: TaskStatus.PENDING,
      },
    });
    expect(repository.findById(response.body.data.id)).toBeTruthy();
  });

  it('POST /api/schedules/push prevents duplicate task with same idempotencyKey', async () => {
    const body = {
      type: TaskType.EMAIL,
      payload: {
        to: ['test@example.com'],
        subject: 'Hello',
        body: 'World',
      },
      idempotencyKey: 'email:welcome:user-1',
    };

    const first = await request(app.getHttpServer())
      .post('/api/schedules/push')
      .send(body)
      .expect(201);
    const second = await request(app.getHttpServer())
      .post('/api/schedules/push')
      .send(body)
      .expect(201);

    expect(second.body).toMatchObject({
      success: true,
      meta: { idempotentReplay: true },
      data: { id: first.body.data.id },
    });
    expect(repository.count()).toBe(1);
  });

  it('Scheduler executes FILE_READ task', async () => {
    const filePath = join(tempDir, 'input.txt');
    await writeFile(filePath, 'one\ntwo\n', 'utf8');
    const createResponse = await request(app.getHttpServer())
      .post('/api/schedules/push')
      .send({
        type: TaskType.FILE_READ,
        payload: { filePath },
      })
      .expect(201);

    await scheduler.runDueTasks();

    const task = repository.findById(createResponse.body.data.id);
    expect(task?.status).toBe(TaskStatus.SUCCESS);
    expect(repository.lastSuccessfulResult()).toEqual({
      fileName: 'input.txt',
      size: 8,
      lineCount: 2,
      preview: 'one\ntwo\n',
    });
  });

  it('GET /api/schedules/:id returns task detail', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/api/schedules')
      .send({
        type: TaskType.FORM_FILL,
        payload: {
          template: 'Hello {{name}}',
          data: { name: 'Tin' },
        },
        scheduleAt: '2026-06-16T12:00:00.000Z',
      })
      .expect(201);

    const detailResponse = await request(app.getHttpServer())
      .get(`/api/schedules/${createResponse.body.data.id}`)
      .expect(200);

    expect(detailResponse.body).toMatchObject({
      success: true,
      data: {
        id: createResponse.body.data.id,
        type: TaskType.FORM_FILL,
        status: TaskStatus.PENDING,
        executions: [],
        logs: [],
      },
    });
  });

  it('GET /api/schedules returns a filtered paginated list', async () => {
    await request(app.getHttpServer())
      .post('/api/schedules')
      .send({
        type: TaskType.EMAIL,
        payload: {
          to: ['test@example.com'],
          subject: 'Hello',
          body: 'World',
        },
        idempotencyKey: 'email:nightly:first',
        scheduleAt: '2026-06-16T12:00:00.000Z',
      })
      .expect(201);
    await request(app.getHttpServer())
      .post('/api/schedules')
      .send({
        type: TaskType.FILE_IMPORT,
        payload: {
          filePath: '/tmp/import.csv',
        },
        idempotencyKey: 'file-import:nightly:second',
        scheduleAt: '2026-06-17T12:00:00.000Z',
      })
      .expect(201);

    const listResponse = await request(app.getHttpServer())
      .get('/api/schedules')
      .query({
        page: 1,
        pageSize: 1,
        search: 'nightly',
        type: TaskType.FILE_IMPORT,
        sortBy: 'createdAt',
        sortDirection: 'desc',
      })
      .expect(200);

    expect(listResponse.body).toMatchObject({
      success: true,
      data: [{ type: TaskType.FILE_IMPORT }],
      meta: {
        pagination: {
          page: 1,
          pageSize: 1,
          total: 1,
          totalPages: 1,
        },
      },
    });
  });

  it('GET /api/schedules/monitoring returns running, failed, and recent executions', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/api/schedules/push')
      .send({
        type: TaskType.FILE_READ,
        payload: { filePath: '/missing/file.txt' },
        maxRetry: 0,
      })
      .expect(201);

    await scheduler.runDueTasks();

    const monitoringResponse = await request(app.getHttpServer())
      .get('/api/schedules/monitoring')
      .expect(200);

    expect(monitoringResponse.body).toMatchObject({
      success: true,
      data: {
        runningTasks: [],
        failedTasks: [
          {
            id: createResponse.body.data.id,
            status: TaskStatus.FAILED,
          },
        ],
        recentExecutions: [
          {
            taskId: createResponse.body.data.id,
            status: ExecutionStatus.FAILED,
            task: {
              id: createResponse.body.data.id,
              type: TaskType.FILE_READ,
            },
          },
        ],
      },
    });
  });

  it('PATCH /api/schedules/:id/cancel cancels pending task', async () => {
    const createResponse = await request(app.getHttpServer())
      .post('/api/schedules')
      .send({
        type: TaskType.EMAIL,
        payload: {
          to: ['test@example.com'],
          subject: 'Hello',
          body: 'World',
        },
        scheduleAt: '2026-06-16T12:00:00.000Z',
      })
      .expect(201);

    const cancelResponse = await request(app.getHttpServer())
      .patch(`/api/schedules/${createResponse.body.data.id}/cancel`)
      .expect(200);

    expect(cancelResponse.body).toMatchObject({
      success: true,
      data: {
        id: createResponse.body.data.id,
        status: TaskStatus.CANCELED,
      },
    });
  });
});

class InMemoryScheduleTaskRepository {
  private readonly tasks = new Map<string, ScheduleTask>();
  private readonly executions = new Map<
    string,
    {
      id: string;
      taskId: string;
      status: ExecutionStatus;
      result?: Prisma.InputJsonValue;
      errorCode?: string;
      errorMessage?: string;
    }
  >();
  private readonly logs: Array<{
    taskId: string;
    executionId: string;
    correlationId: string;
    level: TaskLogLevel;
    message: string;
  }> = [];

  create(data: CreateLike, scheduleAt?: Date) {
    const now = new Date();
    const task: ScheduleTask = {
      id: randomUUID(),
      type: data.type,
      status: TaskStatus.PENDING,
      payload: data.payload,
      scheduleAt:
        scheduleAt ??
        ('scheduleAt' in data && data.scheduleAt
          ? new Date(data.scheduleAt)
          : null),
      cronExpr: 'cronExpr' in data ? (data.cronExpr ?? null) : null,
      idempotencyKey: data.idempotencyKey ?? null,
      retryCount: 'retryCount' in data ? (data.retryCount ?? 0) : 0,
      maxRetry: data.maxRetry ?? 3,
      retryDelaySeconds: data.retryDelaySeconds ?? 60,
      timeoutSeconds: data.timeoutSeconds ?? 300,
      createdAt: now,
      updatedAt: now,
    };

    if (
      task.idempotencyKey &&
      Array.from(this.tasks.values()).some(
        (existingTask) => existingTask.idempotencyKey === task.idempotencyKey,
      )
    ) {
      throw new Prisma.PrismaClientKnownRequestError(
        'Unique constraint failed',
        {
          code: 'P2002',
          clientVersion: 'test',
        },
      );
    }

    this.tasks.set(task.id, task);

    return Promise.resolve(task);
  }

  findAll(query: {
    page?: number | string;
    pageSize?: number | string;
    search?: string;
    status?: TaskStatus;
    type?: TaskType;
    sortBy?: keyof ScheduleTask;
    sortDirection?: 'asc' | 'desc';
  }) {
    const page = Number(query.page ?? 1);
    const pageSize = Number(query.pageSize ?? 10);
    const search = query.search?.toLowerCase();
    const sortBy = query.sortBy ?? 'scheduleAt';
    const sortDirection = query.sortDirection ?? 'asc';
    const filteredTasks = Array.from(this.tasks.values())
      .filter((task) => (query.status ? task.status === query.status : true))
      .filter((task) => (query.type ? task.type === query.type : true))
      .filter((task) =>
        search
          ? task.id.toLowerCase().includes(search) ||
            task.idempotencyKey?.toLowerCase().includes(search) ||
            task.cronExpr?.toLowerCase().includes(search)
          : true,
      )
      .sort(
        (left, right) =>
          (left.scheduleAt?.getTime() ?? left.createdAt.getTime()) -
          (right.scheduleAt?.getTime() ?? right.createdAt.getTime()),
      )
      .sort((left, right) => {
        const leftValue = left[sortBy];
        const rightValue = right[sortBy];
        const comparison =
          leftValue instanceof Date && rightValue instanceof Date
            ? leftValue.getTime() - rightValue.getTime()
            : String(leftValue ?? '').localeCompare(String(rightValue ?? ''));

        return sortDirection === 'asc' ? comparison : -comparison;
      });

    return Promise.resolve({
      data: filteredTasks.slice((page - 1) * pageSize, page * pageSize),
      pagination: {
        page,
        pageSize,
        total: filteredTasks.length,
        totalPages: Math.ceil(filteredTasks.length / pageSize),
      },
    });
  }

  findById(id: string) {
    const task = this.tasks.get(id);

    if (!task) {
      return null;
    }

    const logs = this.logs
      .filter((log) => log.taskId === id)
      .map((log) => ({
        id: `${log.executionId}-${log.message}`,
        ...log,
        createdAt: new Date(),
      }));

    return {
      ...task,
      executions: Array.from(this.executions.values())
        .filter((execution) => execution.taskId === id)
        .map((execution) => ({
          ...execution,
          startedAt: null,
          finishedAt: null,
          errorCode: execution.errorCode ?? null,
          errorMessage: execution.errorMessage ?? null,
          result: execution.result ?? null,
          logs: logs.filter((log) => log.executionId === execution.id),
        })),
      logs,
    };
  }

  findByIdempotencyKey(idempotencyKey: string) {
    return (
      Array.from(this.tasks.values()).find(
        (task) => task.idempotencyKey === idempotencyKey,
      ) ?? null
    );
  }

  findMonitoringSnapshot() {
    const executions = Array.from(this.executions.values()).map(
      (execution) => ({
        ...execution,
        startedAt: null,
        finishedAt: null,
        errorCode: execution.errorCode ?? null,
        errorMessage: execution.errorMessage ?? null,
        result: execution.result ?? null,
      }),
    );
    const tasks = Array.from(this.tasks.values());
    const withLatestExecution = (task: ScheduleTask) => ({
      ...task,
      executions: executions
        .filter((execution) => execution.taskId === task.id)
        .slice(0, 1),
    });

    return Promise.resolve({
      runningTasks: tasks
        .filter((task) => task.status === TaskStatus.RUNNING)
        .map(withLatestExecution),
      failedTasks: tasks
        .filter((task) => task.status === TaskStatus.FAILED)
        .map(withLatestExecution),
      recentExecutions: executions
        .slice()
        .reverse()
        .slice(0, 10)
        .map((execution) => ({
          ...execution,
          task: this.requireTask(execution.taskId),
        })),
    });
  }

  promoteDueRetryingTasks(now = new Date()) {
    let count = 0;

    for (const task of this.tasks.values()) {
      if (
        task.status === TaskStatus.RETRYING &&
        task.scheduleAt &&
        task.scheduleAt <= now
      ) {
        this.tasks.set(task.id, {
          ...task,
          status: TaskStatus.PENDING,
          updatedAt: now,
        });
        count += 1;
      }
    }

    return Promise.resolve({ count });
  }

  claimDueTasks(limit: number) {
    const now = new Date();
    const dueTasks = Array.from(this.tasks.values())
      .filter(
        (task) =>
          task.status === TaskStatus.PENDING &&
          task.scheduleAt &&
          task.scheduleAt <= now,
      )
      .sort(
        (left, right) =>
          (left.scheduleAt?.getTime() ?? 0) -
          (right.scheduleAt?.getTime() ?? 0),
      )
      .slice(0, limit);

    return Promise.resolve(
      dueTasks.map((task) => {
        const executionId = randomUUID();
        const correlationId = executionId;
        const runningTask = {
          ...task,
          status: TaskStatus.RUNNING,
          updatedAt: now,
        };

        this.tasks.set(task.id, runningTask);
        this.executions.set(executionId, {
          id: executionId,
          taskId: task.id,
          status: ExecutionStatus.RUNNING,
        });
        this.logs.push({
          taskId: task.id,
          executionId,
          correlationId,
          level: TaskLogLevel.INFO,
          message: `Claimed ${task.type} task for execution.`,
        });

        return {
          task: runningTask,
          executionId,
          correlationId,
        };
      }),
    );
  }

  update(id: string, data: Partial<CreateLike>) {
    const task = this.requireTask(id);
    const updatedTask = {
      ...task,
      ...data,
      payload: data.payload ?? task.payload,
      scheduleAt:
        'scheduleAt' in data && data.scheduleAt
          ? new Date(data.scheduleAt)
          : task.scheduleAt,
      updatedAt: new Date(),
    };

    this.tasks.set(id, updatedTask);

    return Promise.resolve(updatedTask);
  }

  updateStatus(id: string, status: TaskStatus) {
    const task = this.requireTask(id);
    const updatedTask = { ...task, status, updatedAt: new Date() };

    this.tasks.set(id, updatedTask);

    return Promise.resolve(updatedTask);
  }

  completeExecution(input: {
    task: ScheduleTask;
    executionId: string;
    correlationId: string;
    result: Prisma.InputJsonValue;
  }) {
    const execution = this.executions.get(input.executionId);

    if (execution) {
      this.executions.set(input.executionId, {
        ...execution,
        status: ExecutionStatus.SUCCESS,
        result: input.result,
      });
    }

    this.logs.push({
      taskId: input.task.id,
      executionId: input.executionId,
      correlationId: input.correlationId,
      level: TaskLogLevel.INFO,
      message: 'Task execution completed successfully.',
    });

    return this.updateStatus(input.task.id, TaskStatus.SUCCESS);
  }

  failExecution(input: {
    task: ScheduleTask;
    executionId: string;
    correlationId: string;
    errorCode: string;
    errorMessage: string;
    executionStatus?: ExecutionStatus;
  }) {
    const execution = this.executions.get(input.executionId);
    const nextRetryCount = input.task.retryCount + 1;
    const shouldRetry = input.task.retryCount < input.task.maxRetry;

    if (execution) {
      this.executions.set(input.executionId, {
        ...execution,
        status: input.executionStatus ?? ExecutionStatus.FAILED,
        errorCode: input.errorCode,
        errorMessage: input.errorMessage,
      });
    }

    this.logs.push({
      taskId: input.task.id,
      executionId: input.executionId,
      correlationId: input.correlationId,
      level: shouldRetry ? TaskLogLevel.WARN : TaskLogLevel.ERROR,
      message: shouldRetry
        ? `Task execution failed; retry ${nextRetryCount}/${input.task.maxRetry} scheduled.`
        : 'Task execution failed; max retry reached.',
    });

    const retryDelayMs = input.task.retryDelaySeconds * 1000;
    const updatedTask = {
      ...input.task,
      status: shouldRetry ? TaskStatus.RETRYING : TaskStatus.FAILED,
      retryCount: nextRetryCount,
      scheduleAt: shouldRetry
        ? new Date(Date.now() + retryDelayMs)
        : input.task.scheduleAt,
      updatedAt: new Date(),
    };

    this.tasks.set(input.task.id, updatedTask);

    return Promise.resolve(updatedTask);
  }

  delete(id: string) {
    const task = this.requireTask(id);

    this.tasks.delete(id);

    return Promise.resolve(task);
  }

  count() {
    return this.tasks.size;
  }

  lastSuccessfulResult() {
    return Array.from(this.executions.values())
      .reverse()
      .find((execution) => execution.status === ExecutionStatus.SUCCESS)
      ?.result;
  }

  private requireTask(id: string) {
    const task = this.tasks.get(id);

    if (!task) {
      throw new Error(`Task ${id} was not found.`);
    }

    return task;
  }
}

type CreateLike = {
  type: TaskType;
  payload: Prisma.InputJsonValue;
  scheduleAt?: string;
  cronExpr?: string;
  idempotencyKey?: string;
  retryCount?: number;
  maxRetry?: number;
  retryDelaySeconds?: number;
  timeoutSeconds?: number;
};

@Module({
  controllers: [TasksController],
  providers: [
    TasksService,
    SchedulerEngineService,
    FileReadTaskHandler,
    FileImportTaskHandler,
    FormFillTaskHandler,
    EmailTaskHandler,
    {
      provide: ConfigService,
      useValue: {
        get: (_key: string, fallback?: string) => fallback,
      },
    },
    {
      provide: TaskHandlerRegistry,
      useFactory: (
        fileReadTaskHandler: FileReadTaskHandler,
        fileImportTaskHandler: FileImportTaskHandler,
        formFillTaskHandler: FormFillTaskHandler,
        emailTaskHandler: EmailTaskHandler,
      ) =>
        new TaskHandlerRegistry(
          fileReadTaskHandler,
          fileImportTaskHandler,
          formFillTaskHandler,
          emailTaskHandler,
        ),
      inject: [
        FileReadTaskHandler,
        FileImportTaskHandler,
        FormFillTaskHandler,
        EmailTaskHandler,
      ],
    },
    {
      provide: ScheduleTaskRepository,
      useClass: InMemoryScheduleTaskRepository,
    },
  ],
})
class TestTasksModule {}
