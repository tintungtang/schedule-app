import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ActivatedRoute, convertToParamMap, provideRouter } from '@angular/router';

import {
  ExecutionStatus,
  ScheduleTask,
  TaskLogLevel,
  TaskStatus,
  TaskType,
} from '../../models/schedule-task.model';
import { ScheduleStore } from '../../services/schedule.store';
import { NotificationService } from '../../shared/notification.service';
import { ScheduleDetailPage } from './schedule-detail-page';

function createTask(overrides: Partial<ScheduleTask> = {}): ScheduleTask {
  return {
    id: 'task_1',
    type: TaskType.FILE_READ,
    status: TaskStatus.PENDING,
    payload: { filePath: '/tmp/example.txt' },
    scheduleAt: null,
    cronExpr: '*/15 * * * *',
    idempotencyKey: 'idempotent-1',
    retryCount: 1,
    maxRetry: 3,
    retryDelaySeconds: 60,
    timeoutSeconds: 300,
    createdAt: '2026-06-17T00:00:00.000Z',
    updatedAt: '2026-06-17T00:00:00.000Z',
    executions: [
      {
        id: 'execution_1',
        taskId: 'task_1',
        status: ExecutionStatus.SUCCESS,
        startedAt: '2026-06-17T00:00:00.000Z',
        finishedAt: '2026-06-17T00:01:05.000Z',
        errorCode: null,
        errorMessage: null,
        result: null,
      },
    ],
    logs: [
      {
        id: 'log_1',
        taskId: 'task_1',
        executionId: 'execution_1',
        level: TaskLogLevel.INFO,
        message: 'Task completed',
        correlationId: 'correlation-1',
        createdAt: '2026-06-17T00:01:05.000Z',
      },
    ],
    ...overrides,
  };
}

describe('ScheduleDetailPage', () => {
  let fixture: ComponentFixture<ScheduleDetailPage>;
  let selectedTaskSignal: ReturnType<typeof signal<ScheduleTask | null>>;
  let loadingSignal: ReturnType<typeof signal<boolean>>;
  let errorSignal: ReturnType<typeof signal<string | null>>;
  let store: {
    selectedTask: typeof selectedTaskSignal;
    loading: typeof loadingSignal;
    error: typeof errorSignal;
    loadTask: ReturnType<typeof vi.fn>;
    cancelTask: ReturnType<typeof vi.fn>;
    setError: ReturnType<typeof vi.fn>;
    isCanceling: ReturnType<typeof vi.fn>;
  };
  let notifications: { success: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    selectedTaskSignal = signal<ScheduleTask | null>(createTask());
    loadingSignal = signal(false);
    errorSignal = signal<string | null>(null);
    store = {
      selectedTask: selectedTaskSignal,
      loading: loadingSignal,
      error: errorSignal,
      loadTask: vi.fn(() => Promise.resolve(selectedTaskSignal())),
      cancelTask: vi.fn(() => Promise.resolve(createTask())),
      setError: vi.fn((message: string) => errorSignal.set(message)),
      isCanceling: vi.fn(() => false),
    };
    notifications = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [ScheduleDetailPage],
      providers: [
        provideRouter([]),
        {
          provide: ActivatedRoute,
          useValue: {
            snapshot: {
              paramMap: convertToParamMap({ id: 'task_1' }),
            },
          },
        },
        { provide: ScheduleStore, useValue: store },
        { provide: NotificationService, useValue: notifications },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(ScheduleDetailPage);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  it('loads the task from the route and renders summary details', () => {
    expect(store.loadTask).toHaveBeenCalledWith('task_1');
    expect(fixture.nativeElement.textContent).toContain('task_1');
    expect(fixture.nativeElement.textContent).toContain('*/15 * * * *');
    expect(fixture.nativeElement.textContent).toContain('1 / 3');
    expect(fixture.nativeElement.textContent).toContain('idempotent-1');
  });

  it('switches to execution and log tabs', () => {
    component().setTab('executions');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('1m 5s');
    expect(fixture.nativeElement.textContent).toContain('SUCCESS');

    component().setTab('logs');
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('correlation-1');
    expect(fixture.nativeElement.textContent).toContain('Task completed');
  });

  it('refreshes the current route task', () => {
    store.loadTask.mockClear();

    component().refresh();

    expect(store.loadTask).toHaveBeenCalledWith('task_1');
  });

  it('opens and confirms cancellation for pending tasks', async () => {
    component().requestCancelTask(selectedTaskSignal() as ScheduleTask);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cancel task task_1?');

    component().confirmCancelTask();
    await fixture.whenStable();

    expect(store.cancelTask).toHaveBeenCalledWith('task_1');
    expect(notifications.success).toHaveBeenCalledWith(
      'Task task_1 was canceled.',
    );
  });

  it('disables cancellation for non-cancelable tasks', () => {
    const task = createTask({ status: TaskStatus.SUCCESS });

    expect(component().canCancel(task)).toBe(false);
    expect(component().isCancelDisabled(task)).toBe(true);
  });

  function component() {
    return fixture.componentInstance as unknown as {
      setTab(tab: 'summary' | 'executions' | 'logs'): void;
      refresh(): void;
      requestCancelTask(task: ScheduleTask): void;
      confirmCancelTask(): void;
      canCancel(task: ScheduleTask): boolean;
      isCancelDisabled(task: ScheduleTask): boolean;
    };
  }
});
