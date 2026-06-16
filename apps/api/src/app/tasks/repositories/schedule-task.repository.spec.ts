import {
  ExecutionStatus,
  ScheduleTask,
  TaskStatus,
  TaskType,
} from '@prisma/client';

import { PrismaService } from '../../prisma/prisma.service';
import { ScheduleTaskRepository } from './schedule-task.repository';

function createTask(overrides: Partial<ScheduleTask> = {}): ScheduleTask {
  const now = new Date('2026-06-16T10:00:00.000Z');

  return {
    id: 'task-id',
    type: TaskType.EMAIL,
    status: TaskStatus.RUNNING,
    payload: {},
    scheduleAt: now,
    cronExpr: null,
    idempotencyKey: null,
    retryCount: 0,
    maxRetry: 3,
    retryDelaySeconds: 30,
    timeoutSeconds: 300,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('ScheduleTaskRepository', () => {
  beforeEach(() => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-06-16T10:00:00.000Z'));
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('marks a failed execution as retrying when retryCount is below maxRetry', async () => {
    const task = createTask({ retryCount: 1, maxRetry: 3 });
    const tx = createTransactionMock();
    const repository = new ScheduleTaskRepository({
      $transaction: vi.fn((callback) => callback(tx)),
    } as unknown as PrismaService);

    await repository.failExecution({
      task,
      executionId: 'execution-id',
      correlationId: 'correlation-id',
      errorCode: 'Error',
      errorMessage: 'boom',
    });

    expect(tx.taskExecution.update).toHaveBeenCalledWith({
      where: { id: 'execution-id' },
      data: expect.objectContaining({
        status: ExecutionStatus.FAILED,
        errorCode: 'Error',
        errorMessage: 'boom',
      }),
    });
    expect(tx.scheduleTask.update).toHaveBeenCalledWith({
      where: { id: task.id },
      data: {
        status: TaskStatus.RETRYING,
        retryCount: 2,
        scheduleAt: new Date('2026-06-16T10:00:30.000Z'),
      },
    });
  });

  it('marks a failed execution as failed when retryCount reaches maxRetry', async () => {
    const task = createTask({ retryCount: 3, maxRetry: 3 });
    const tx = createTransactionMock();
    const repository = new ScheduleTaskRepository({
      $transaction: vi.fn((callback) => callback(tx)),
    } as unknown as PrismaService);

    await repository.failExecution({
      task,
      executionId: 'execution-id',
      correlationId: 'correlation-id',
      errorCode: 'Error',
      errorMessage: 'boom',
    });

    expect(tx.scheduleTask.update).toHaveBeenCalledWith({
      where: { id: task.id },
      data: {
        status: TaskStatus.FAILED,
        retryCount: 4,
        scheduleAt: undefined,
      },
    });
  });

  it('promotes due retrying tasks back to pending', async () => {
    const prisma = {
      scheduleTask: {
        updateMany: vi.fn(),
      },
    };
    const repository = new ScheduleTaskRepository(
      prisma as unknown as PrismaService,
    );
    const now = new Date('2026-06-16T10:01:00.000Z');

    await repository.promoteDueRetryingTasks(now);

    expect(prisma.scheduleTask.updateMany).toHaveBeenCalledWith({
      where: {
        status: TaskStatus.RETRYING,
        scheduleAt: {
          lte: now,
        },
      },
      data: {
        status: TaskStatus.PENDING,
      },
    });
  });

  it('reschedules a cron task after successful execution', async () => {
    const task = createTask({
      cronExpr: '*/15 * * * *',
      retryCount: 2,
    });
    const tx = createTransactionMock();
    const repository = new ScheduleTaskRepository({
      $transaction: vi.fn((callback) => callback(tx)),
    } as unknown as PrismaService);

    await repository.completeExecution({
      task,
      executionId: 'execution-id',
      correlationId: 'correlation-id',
      result: { ok: true },
    });

    expect(tx.scheduleTask.update).toHaveBeenCalledWith({
      where: { id: task.id },
      data: {
        status: TaskStatus.PENDING,
        retryCount: 0,
        scheduleAt: new Date('2026-06-16T10:15:00.000Z'),
      },
    });
  });
});

function createTransactionMock() {
  return {
    taskExecution: {
      update: vi.fn(),
    },
    scheduleTask: {
      update: vi.fn(),
    },
    taskLog: {
      create: vi.fn(),
    },
  };
}
