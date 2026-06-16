import {
  ExecutionStatus,
  ScheduleTask,
  TaskStatus,
  TaskType,
} from '@prisma/client';

import { TaskHandlerRegistry } from '../handlers/task-handler.registry';
import { ScheduleTaskRepository } from '../repositories/schedule-task.repository';
import { SchedulerEngineService } from './scheduler-engine.service';

function createTask(overrides: Partial<ScheduleTask> = {}): ScheduleTask {
  const now = new Date();

  return {
    id: 'task-id',
    type: TaskType.EMAIL,
    status: TaskStatus.RUNNING,
    payload: {},
    scheduleAt: now,
    cronExpr: null,
    idempotencyKey: null,
    retryCount: 0,
    maxRetry: 1,
    retryDelaySeconds: 60,
    timeoutSeconds: 1,
    createdAt: now,
    updatedAt: now,
    ...overrides,
  };
}

describe('SchedulerEngineService', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('promotes due retrying tasks before claiming pending tasks', async () => {
    const task = createTask();
    const repository = createRepositoryMock([
      {
        task,
        executionId: 'execution-id',
        correlationId: 'correlation-id',
      },
    ]);
    const registry = createRegistryMock(
      vi.fn().mockResolvedValue({ result: { ok: true } }),
    );
    const scheduler = new SchedulerEngineService(
      repository as unknown as ScheduleTaskRepository,
      registry as unknown as TaskHandlerRegistry,
    );

    await scheduler.runDueTasks();

    expect(
      repository.promoteDueRetryingTasks.mock.invocationCallOrder[0],
    ).toBeLessThan(repository.claimDueTasks.mock.invocationCallOrder[0]);
    expect(repository.completeExecution).toHaveBeenCalledWith({
      taskId: task.id,
      executionId: 'execution-id',
      correlationId: 'correlation-id',
      result: { ok: true },
    });
  });

  it('records timed out executions through the retry failure path', async () => {
    const task = createTask({ timeoutSeconds: 1 });
    const repository = createRepositoryMock([
      {
        task,
        executionId: 'execution-id',
        correlationId: 'correlation-id',
      },
    ]);
    const registry = createRegistryMock(
      vi.fn(
        () =>
          new Promise<never>((resolve) => {
            void resolve;
          }),
      ),
    );
    const scheduler = new SchedulerEngineService(
      repository as unknown as ScheduleTaskRepository,
      registry as unknown as TaskHandlerRegistry,
    );

    const run = scheduler.runDueTasks();
    await vi.advanceTimersByTimeAsync(1000);
    await run;

    expect(repository.failExecution).toHaveBeenCalledWith(
      expect.objectContaining({
        task,
        executionId: 'execution-id',
        correlationId: 'correlation-id',
        errorCode: 'TaskTimeoutError',
        executionStatus: ExecutionStatus.TIMED_OUT,
      }),
    );
    expect(repository.completeExecution).not.toHaveBeenCalled();
  });

  it('records failed executions through the retry failure path', async () => {
    const task = createTask({ retryCount: 0, maxRetry: 2 });
    const repository = createRepositoryMock([
      {
        task,
        executionId: 'execution-id',
        correlationId: 'correlation-id',
      },
    ]);
    const registry = createRegistryMock(
      vi.fn().mockRejectedValue(new Error('temporary failure')),
    );
    const scheduler = new SchedulerEngineService(
      repository as unknown as ScheduleTaskRepository,
      registry as unknown as TaskHandlerRegistry,
    );

    await scheduler.runDueTasks();

    expect(repository.failExecution).toHaveBeenCalledWith(
      expect.objectContaining({
        task,
        executionId: 'execution-id',
        correlationId: 'correlation-id',
        errorCode: 'Error',
        errorMessage: 'temporary failure',
        executionStatus: ExecutionStatus.FAILED,
      }),
    );
    expect(repository.completeExecution).not.toHaveBeenCalled();
  });
});

function createRepositoryMock(
  claimedTasks: Array<{
    task: ScheduleTask;
    executionId: string;
    correlationId: string;
  }>,
) {
  return {
    promoteDueRetryingTasks: vi.fn().mockResolvedValue({ count: 0 }),
    claimDueTasks: vi.fn().mockResolvedValue(claimedTasks),
    completeExecution: vi.fn(),
    failExecution: vi.fn(),
  };
}

function createRegistryMock(execute: ReturnType<typeof vi.fn>) {
  return {
    get: vi.fn(() => ({
      type: TaskType.EMAIL,
      execute,
    })),
  };
}
