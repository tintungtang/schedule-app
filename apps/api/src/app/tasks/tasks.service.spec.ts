import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, ScheduleTask, TaskStatus, TaskType } from '@prisma/client';

import { ScheduleTaskRepository } from './repositories/schedule-task.repository';
import { TasksService } from './tasks.service';

function createTask(status: TaskStatus): ScheduleTask {
  const now = new Date();

  return {
    id: 'task-id',
    type: TaskType.EMAIL,
    status,
    payload: {},
    scheduleAt: now,
    cronExpr: null,
    idempotencyKey: null,
    retryCount: 0,
    maxRetry: 3,
    retryDelaySeconds: 60,
    timeoutSeconds: 300,
    createdAt: now,
    updatedAt: now,
  };
}

describe('TasksService', () => {
  let repository: {
    create: ReturnType<typeof vi.fn>;
    findById: ReturnType<typeof vi.fn>;
    findByIdempotencyKey: ReturnType<typeof vi.fn>;
    updateStatus: ReturnType<typeof vi.fn>;
  };
  let service: TasksService;

  beforeEach(() => {
    repository = {
      create: vi.fn(),
      findById: vi.fn(),
      findByIdempotencyKey: vi.fn(),
      updateStatus: vi.fn(),
    };
    service = new TasksService(repository as unknown as ScheduleTaskRepository);
  });

  it('creates a scheduled task', async () => {
    const task = createTask(TaskStatus.PENDING);
    const dto = {
      type: TaskType.EMAIL,
      payload: { to: ['test@example.com'] },
      scheduleAt: task.scheduleAt?.toISOString(),
    };
    repository.create.mockResolvedValue(task);

    await expect(service.create(dto)).resolves.toEqual({
      task,
      idempotentReplay: false,
    });
    expect(repository.create).toHaveBeenCalledWith(dto, undefined);
  });

  it('requires scheduleAt or cronExpr when creating a scheduled task', async () => {
    await expect(
      service.create({ type: TaskType.EMAIL, payload: {} }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('rejects invalid cron expressions', async () => {
    await expect(
      service.create({
        type: TaskType.EMAIL,
        payload: {},
        cronExpr: '* * *',
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('returns the existing task for an idempotency replay', async () => {
    const task = createTask(TaskStatus.PENDING);
    repository.findByIdempotencyKey.mockResolvedValue(task);

    await expect(
      service.push({
        type: TaskType.EMAIL,
        payload: {},
        idempotencyKey: 'same-key',
      }),
    ).resolves.toEqual({ task, idempotentReplay: true });
    expect(repository.create).not.toHaveBeenCalled();
  });

  it('recovers a concurrent idempotency race from a unique constraint error', async () => {
    const task = createTask(TaskStatus.PENDING);
    const error = new Prisma.PrismaClientKnownRequestError(
      'Unique constraint failed',
      {
        code: 'P2002',
        clientVersion: 'test',
      },
    );
    repository.findByIdempotencyKey
      .mockResolvedValueOnce(null)
      .mockResolvedValueOnce(task);
    repository.create.mockRejectedValue(error);

    await expect(
      service.push({
        type: TaskType.EMAIL,
        payload: {},
        idempotencyKey: 'same-key',
      }),
    ).resolves.toEqual({ task, idempotentReplay: true });
  });

  it.each([TaskStatus.PENDING, TaskStatus.RETRYING])(
    'cancels a %s task',
    async (status) => {
      const task = createTask(status);
      const canceledTask = { ...task, status: TaskStatus.CANCELED };
      repository.findById.mockResolvedValue(task);
      repository.updateStatus.mockResolvedValue(canceledTask);

      await expect(service.cancel(task.id)).resolves.toEqual(canceledTask);
      expect(repository.updateStatus).toHaveBeenCalledWith(
        task.id,
        TaskStatus.CANCELED,
      );
    },
  );

  it.each([
    TaskStatus.RUNNING,
    TaskStatus.SUCCESS,
    TaskStatus.FAILED,
    TaskStatus.CANCELED,
  ])('rejects canceling a %s task', async (status) => {
    const task = createTask(status);
    repository.findById.mockResolvedValue(task);

    await expect(service.cancel(task.id)).rejects.toBeInstanceOf(
      ConflictException,
    );
    expect(repository.updateStatus).not.toHaveBeenCalled();
  });

  it('returns not found when canceling an unknown task', async () => {
    repository.findById.mockResolvedValue(null);

    await expect(service.cancel('missing-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(repository.updateStatus).not.toHaveBeenCalled();
  });
});
