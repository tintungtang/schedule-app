import { TestBed } from '@angular/core/testing';
import { Subject, of } from 'rxjs';

import {
  CancelScheduleResponse,
  ListSchedulesResponse,
  ScheduleTask,
  TaskStatus,
  TaskType,
} from '../models/schedule-task.model';
import { ScheduleApiService } from './schedule-api.service';
import { ScheduleService } from './schedule.service';

function createTask(overrides: Partial<ScheduleTask> = {}): ScheduleTask {
  return {
    id: 'task_1',
    type: TaskType.FILE_READ,
    status: TaskStatus.PENDING,
    payload: { filePath: '/tmp/example.txt' },
    scheduleAt: null,
    cronExpr: null,
    idempotencyKey: null,
    retryCount: 0,
    maxRetry: 3,
    retryDelaySeconds: 60,
    timeoutSeconds: 300,
    createdAt: '2026-06-17T00:00:00.000Z',
    updatedAt: '2026-06-17T00:00:00.000Z',
    ...overrides,
  };
}

describe('ScheduleService', () => {
  const scheduleApi = {
    listSchedules: vi.fn(),
    cancelSchedule: vi.fn(),
  };

  beforeEach(() => {
    scheduleApi.listSchedules.mockReset();
    scheduleApi.cancelSchedule.mockReset();

    TestBed.configureTestingModule({
      providers: [{ provide: ScheduleApiService, useValue: scheduleApi }],
    });
  });

  it('optimistically marks a task canceled while the cancel request is pending', () => {
    const service = TestBed.inject(ScheduleService);
    const task = createTask();
    const cancelResponse = new Subject<CancelScheduleResponse>();

    scheduleApi.listSchedules.mockReturnValue(
      of<ListSchedulesResponse>({ success: true, data: [task] }),
    );
    scheduleApi.cancelSchedule.mockReturnValue(cancelResponse);

    service
      .loadSchedules({ page: 1, pageSize: 10, sortBy: 'scheduleAt' })
      .subscribe();
    service.cancelSchedule(task.id).subscribe();

    expect(service.tasks()[0].status).toBe(TaskStatus.CANCELED);
    expect(service.isCanceling(task.id)).toBe(true);

    cancelResponse.next({
      success: true,
      data: createTask({ status: TaskStatus.CANCELED }),
    });
    cancelResponse.complete();

    expect(service.tasks()[0].status).toBe(TaskStatus.CANCELED);
    expect(service.isCanceling(task.id)).toBe(false);
  });

  it('rolls back the optimistic cancel when the request fails', () => {
    const service = TestBed.inject(ScheduleService);
    const task = createTask();
    const cancelResponse = new Subject<CancelScheduleResponse>();

    scheduleApi.listSchedules.mockReturnValue(
      of<ListSchedulesResponse>({ success: true, data: [task] }),
    );
    scheduleApi.cancelSchedule.mockReturnValue(cancelResponse);

    service
      .loadSchedules({ page: 1, pageSize: 10, sortBy: 'scheduleAt' })
      .subscribe();
    service.cancelSchedule(task.id).subscribe({ error: () => undefined });

    expect(service.tasks()[0].status).toBe(TaskStatus.CANCELED);

    cancelResponse.error(new Error('Nope'));

    expect(service.tasks()[0].status).toBe(TaskStatus.PENDING);
    expect(service.isCanceling(task.id)).toBe(false);
  });
});
