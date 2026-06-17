import { TestBed } from '@angular/core/testing';
import { firstValueFrom, of, throwError } from 'rxjs';

import { SchedulesApi } from '../api/generated';
import { TaskStatus, TaskType } from '../models/schedule-task.model';
import { ApiClientError } from './api-client-error';
import { ScheduleApiService } from './schedule-api.service';

describe('ScheduleApiService', () => {
  const schedulesApi = {
    create: vi.fn(),
    push: vi.fn(),
    findAll: vi.fn(),
    findOne: vi.fn(),
    monitoring: vi.fn(),
    cancel: vi.fn(),
  };

  beforeEach(() => {
    Object.values(schedulesApi).forEach((spy) => spy.mockReset());

    TestBed.configureTestingModule({
      providers: [
        ScheduleApiService,
        { provide: SchedulesApi, useValue: schedulesApi },
      ],
    });
  });

  it('passes create schedule payloads to the generated API', async () => {
    const service = TestBed.inject(ScheduleApiService);
    const request = {
      type: TaskType.EMAIL,
      payload: { to: ['ops@example.com'], subject: 'Ready', body: 'Done' },
      scheduleAt: '2026-06-18T00:00:00.000Z',
      maxRetry: 3,
      timeoutSeconds: 300,
    };
    const response = { success: true, data: { id: 'task_1' } };

    schedulesApi.create.mockReturnValue(of(response));

    await expect(firstValueFrom(service.createSchedule(request))).resolves.toBe(
      response,
    );
    expect(schedulesApi.create).toHaveBeenCalledWith(
      { createScheduleTaskDto: request },
      'body',
    );
  });

  it('passes list filters to the generated API without reshaping values', async () => {
    const service = TestBed.inject(ScheduleApiService);
    const response = { success: true, data: [] };

    schedulesApi.findAll.mockReturnValue(of(response));

    await firstValueFrom(
      service.listSchedules({
        page: 2,
        pageSize: 25,
        search: 'import',
        status: TaskStatus.PENDING,
        type: TaskType.FILE_IMPORT,
        sortBy: 'createdAt',
        sortDirection: 'desc',
      }),
    );

    expect(schedulesApi.findAll).toHaveBeenCalledWith(
      {
        page: 2,
        pageSize: 25,
        search: 'import',
        status: TaskStatus.PENDING,
        type: TaskType.FILE_IMPORT,
        sortBy: 'createdAt',
        sortDirection: 'desc',
      },
      'body',
    );
  });

  it('wraps unsuccessful envelopes as ApiClientError instances', async () => {
    const service = TestBed.inject(ScheduleApiService);

    schedulesApi.findOne.mockReturnValue(
      of({
        success: false,
        error: {
          code: 'SCHEDULE_NOT_FOUND',
          message: 'Schedule not found.',
          details: { id: 'missing' },
        },
        correlationId: 'correlation-1',
      }),
    );

    await expect(
      firstValueFrom(service.getSchedule({ id: 'missing' })),
    ).rejects.toMatchObject({
      kind: 'api',
      code: 'SCHEDULE_NOT_FOUND',
      message: 'Schedule not found.',
      details: { id: 'missing' },
      correlationId: 'correlation-1',
    });
  });

  it('normalizes thrown transport errors through toApiClientError', async () => {
    const service = TestBed.inject(ScheduleApiService);

    schedulesApi.cancel.mockReturnValue(throwError(() => new Error('boom')));

    await expect(
      firstValueFrom(service.cancelSchedule({ id: 'task_1' })),
    ).rejects.toBeInstanceOf(ApiClientError);
    expect(schedulesApi.cancel).toHaveBeenCalledWith({ id: 'task_1' }, 'body');
  });

  it('forwards push and monitoring requests', async () => {
    const service = TestBed.inject(ScheduleApiService);
    const pushRequest = {
      type: TaskType.FILE_READ,
      payload: { filePath: '/tmp/a.txt' },
      maxRetry: 1,
      timeoutSeconds: 30,
    };

    schedulesApi.push.mockReturnValue(of({ success: true }));
    schedulesApi.monitoring.mockReturnValue(of({ success: true, data: {} }));

    await firstValueFrom(service.pushSchedule(pushRequest));
    await firstValueFrom(service.getMonitoringSnapshot());

    expect(schedulesApi.push).toHaveBeenCalledWith(
      { pushScheduleTaskDto: pushRequest },
      'body',
    );
    expect(schedulesApi.monitoring).toHaveBeenCalledWith('body');
  });
});
