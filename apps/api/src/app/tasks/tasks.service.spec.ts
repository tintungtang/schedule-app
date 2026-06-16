import { ConflictException } from '@nestjs/common';
import { ScheduleTask, TaskStatus, TaskType } from '@prisma/client';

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
    findById: ReturnType<typeof vi.fn>;
    updateStatus: ReturnType<typeof vi.fn>;
  };
  let service: TasksService;

  beforeEach(() => {
    repository = {
      findById: vi.fn(),
      updateStatus: vi.fn(),
    };
    service = new TasksService(repository as unknown as ScheduleTaskRepository);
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
});
