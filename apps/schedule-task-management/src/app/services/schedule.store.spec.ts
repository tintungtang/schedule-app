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
import { ScheduleStore } from './schedule.store';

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

describe('ScheduleStore', () => {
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

  it('optimistically marks a task canceled while the cancel request is pending', async () => {
    const store = TestBed.inject(ScheduleStore);
    const task = createTask();
    const cancelResponse = new Subject<CancelScheduleResponse>();

    scheduleApi.listSchedules.mockReturnValue(
      of<ListSchedulesResponse>({ success: true, data: [task] }),
    );
    scheduleApi.cancelSchedule.mockReturnValue(cancelResponse);

    await store.loadSchedules({ page: 1, pageSize: 10 });
    const cancelPromise = store.cancelTask(task.id);

    expect(store.schedules()[0].status).toBe(TaskStatus.CANCELED);
    expect(store.isCanceling(task.id)).toBe(true);

    cancelResponse.next({
      success: true,
      data: createTask({ status: TaskStatus.CANCELED }),
    });
    cancelResponse.complete();
    await cancelPromise;

    expect(store.schedules()[0].status).toBe(TaskStatus.CANCELED);
    expect(store.isCanceling(task.id)).toBe(false);
  });

  it('rolls back the optimistic cancel when the request fails', async () => {
    const store = TestBed.inject(ScheduleStore);
    const task = createTask();
    const cancelResponse = new Subject<CancelScheduleResponse>();

    scheduleApi.listSchedules.mockReturnValue(
      of<ListSchedulesResponse>({ success: true, data: [task] }),
    );
    scheduleApi.cancelSchedule.mockReturnValue(cancelResponse);

    await store.loadSchedules({ page: 1, pageSize: 10 });
    const cancelPromise = store.cancelTask(task.id).catch(() => undefined);

    expect(store.schedules()[0].status).toBe(TaskStatus.CANCELED);

    cancelResponse.error(new Error('Nope'));
    await cancelPromise;

    expect(store.schedules()[0].status).toBe(TaskStatus.PENDING);
    expect(store.isCanceling(task.id)).toBe(false);
  });
});
