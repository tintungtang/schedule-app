import { TestBed } from '@angular/core/testing';
import { Subject, of, throwError } from 'rxjs';

import {
  CancelScheduleResponse,
  GetScheduleResponse,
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
    getSchedule: vi.fn(),
    createSchedule: vi.fn(),
    cancelSchedule: vi.fn(),
  };

  beforeEach(() => {
    scheduleApi.listSchedules.mockReset();
    scheduleApi.getSchedule.mockReset();
    scheduleApi.createSchedule.mockReset();
    scheduleApi.cancelSchedule.mockReset();

    TestBed.configureTestingModule({
      providers: [{ provide: ScheduleApiService, useValue: scheduleApi }],
    });
  });

  it('builds trimmed list requests and updates pagination from the response', async () => {
    const store = TestBed.inject(ScheduleStore);
    const task = createTask({ id: 'task_2', status: TaskStatus.RUNNING });

    scheduleApi.listSchedules.mockReturnValue(
      of<ListSchedulesResponse>({
        success: true,
        data: [task],
        meta: {
          pagination: {
            page: 2,
            pageSize: 25,
            total: 51,
            totalPages: 3,
          },
        },
      }),
    );

    await store.loadSchedules({
      page: 2,
      pageSize: 25,
      search: '  import  ',
      status: TaskStatus.RUNNING,
      type: TaskType.FILE_IMPORT,
      sortBy: 'createdAt',
      sortDirection: 'desc',
    });

    expect(scheduleApi.listSchedules).toHaveBeenCalledWith({
      page: 2,
      pageSize: 25,
      search: 'import',
      status: TaskStatus.RUNNING,
      type: TaskType.FILE_IMPORT,
      sortBy: 'createdAt',
      sortDirection: 'desc',
    });
    expect(store.schedules()).toEqual([task]);
    expect(store.pagination()).toEqual({
      page: 2,
      pageSize: 25,
      total: 51,
      totalPages: 3,
    });
    expect(store.runningTasks()).toBe(1);
  });

  it('ignores stale list responses from earlier requests', async () => {
    const store = TestBed.inject(ScheduleStore);
    const firstResponse = new Subject<ListSchedulesResponse>();
    const secondResponse = new Subject<ListSchedulesResponse>();

    scheduleApi.listSchedules
      .mockReturnValueOnce(firstResponse)
      .mockReturnValueOnce(secondResponse);

    const firstLoad = store.loadSchedules({ search: 'first' });
    const secondLoad = store.loadSchedules({ search: 'second' });

    secondResponse.next({
      success: true,
      data: [createTask({ id: 'newer' })],
    });
    secondResponse.complete();
    await secondLoad;

    firstResponse.next({
      success: true,
      data: [createTask({ id: 'stale' })],
    });
    firstResponse.complete();
    await firstLoad;

    expect(store.schedules().map((task) => task.id)).toEqual(['newer']);
    expect(store.loading()).toBe(false);
  });

  it('sets load errors and clears loading when loading schedules fails', async () => {
    const store = TestBed.inject(ScheduleStore);

    scheduleApi.listSchedules.mockReturnValue(
      throwError(() => new Error('network')),
    );

    await expect(store.loadSchedules()).rejects.toThrow('network');

    expect(store.error()).toBe('Unable to load schedules.');
    expect(store.loading()).toBe(false);
  });

  it('loads a selected task and exposes status counters', async () => {
    const store = TestBed.inject(ScheduleStore);
    const selectedTask = createTask({
      id: 'task_selected',
      status: TaskStatus.SUCCESS,
    });

    scheduleApi.getSchedule.mockReturnValue(
      of<GetScheduleResponse>({ success: true, data: selectedTask }),
    );

    const result = await store.loadTask(selectedTask.id);

    expect(scheduleApi.getSchedule).toHaveBeenCalledWith({
      id: selectedTask.id,
    });
    expect(result).toEqual(selectedTask);
    expect(store.selectedTask()).toEqual(selectedTask);
  });

  it('prepends newly created tasks to the current list', async () => {
    const store = TestBed.inject(ScheduleStore);
    const existingTask = createTask({ id: 'existing' });
    const createdTask = createTask({ id: 'created', type: TaskType.EMAIL });

    scheduleApi.listSchedules.mockReturnValue(
      of<ListSchedulesResponse>({ success: true, data: [existingTask] }),
    );
    scheduleApi.createSchedule.mockReturnValue(
      of({ success: true, data: createdTask }),
    );

    await store.loadSchedules();
    await store.createTask({
      type: TaskType.EMAIL,
      payload: { to: ['ops@example.com'], subject: 'Hi', body: 'Body' },
      maxRetry: 2,
      timeoutSeconds: 60,
    });

    expect(store.schedules().map((task) => task.id)).toEqual([
      'created',
      'existing',
    ]);
    expect(store.loading()).toBe(false);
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
