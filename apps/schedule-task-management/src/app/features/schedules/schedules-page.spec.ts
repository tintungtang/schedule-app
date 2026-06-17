import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';

import {
  PaginationMeta,
  ScheduleTask,
  TaskStatus,
  TaskType,
} from '../../models/schedule-task.model';
import { ScheduleFilters, ScheduleStore } from '../../services/schedule.store';
import { NotificationService } from '../../shared/notification.service';
import { SchedulesPage } from './schedules-page';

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

describe('SchedulesPage', () => {
  let fixture: ComponentFixture<SchedulesPage>;
  let filtersSignal: ReturnType<typeof signal<ScheduleFilters>>;
  let paginationSignal: ReturnType<typeof signal<PaginationMeta>>;
  let schedulesSignal: ReturnType<typeof signal<ScheduleTask[]>>;
  let loadingSignal: ReturnType<typeof signal<boolean>>;
  let errorSignal: ReturnType<typeof signal<string | null>>;
  let store: {
    filters: typeof filtersSignal;
    pagination: typeof paginationSignal;
    schedules: typeof schedulesSignal;
    loading: typeof loadingSignal;
    error: typeof errorSignal;
    loadSchedules: ReturnType<typeof vi.fn>;
    updateFilters: ReturnType<typeof vi.fn>;
    cancelTask: ReturnType<typeof vi.fn>;
    setError: ReturnType<typeof vi.fn>;
    isCanceling: ReturnType<typeof vi.fn>;
  };
  let notifications: { success: ReturnType<typeof vi.fn> };

  beforeEach(async () => {
    vi.useFakeTimers();

    filtersSignal = signal<ScheduleFilters>({
      page: 1,
      pageSize: 10,
      search: '',
      status: '',
      type: '',
      sortBy: 'scheduleAt',
      sortDirection: 'asc',
    });
    paginationSignal = signal<PaginationMeta>({
      page: 1,
      pageSize: 10,
      total: 2,
      totalPages: 2,
    });
    schedulesSignal = signal<ScheduleTask[]>([
      createTask(),
      createTask({
        id: 'task_2',
        status: TaskStatus.SUCCESS,
        type: TaskType.EMAIL,
        scheduleAt: '2026-06-18T00:00:00.000Z',
      }),
    ]);
    loadingSignal = signal(false);
    errorSignal = signal<string | null>(null);
    store = {
      filters: filtersSignal,
      pagination: paginationSignal,
      schedules: schedulesSignal,
      loading: loadingSignal,
      error: errorSignal,
      loadSchedules: vi.fn(() => Promise.resolve([])),
      updateFilters: vi.fn((patch: Partial<ScheduleFilters>) => {
        filtersSignal.update((current) => ({ ...current, ...patch }));
      }),
      cancelTask: vi.fn(() => Promise.resolve(createTask())),
      setError: vi.fn((message: string) => errorSignal.set(message)),
      isCanceling: vi.fn(() => false),
    };
    notifications = { success: vi.fn() };

    await TestBed.configureTestingModule({
      imports: [SchedulesPage],
      providers: [
        provideRouter([]),
        { provide: ScheduleStore, useValue: store },
        { provide: NotificationService, useValue: notifications },
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(SchedulesPage);
    fixture.detectChanges();
    vi.runOnlyPendingTimers();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('loads schedules on startup and renders list rows', () => {
    expect(store.loadSchedules).toHaveBeenCalled();
    expect(fixture.nativeElement.textContent).toContain('task_1');
    expect(fixture.nativeElement.textContent).toContain('task_2');
    expect(fixture.nativeElement.textContent).toContain('Immediate');
    expect(fixture.nativeElement.textContent).toContain('Showing 1-2 of 2');
  });

  it('updates filters from toolbar and pagination controls', () => {
    const searchInput: HTMLInputElement =
      fixture.nativeElement.querySelector('input[type="search"]');

    searchInput.value = 'email';
    searchInput.dispatchEvent(new Event('input'));
    fixture.detectChanges();

    expect(store.updateFilters).toHaveBeenCalledWith({
      search: 'email',
      page: 1,
    });

    component().nextPage();
    expect(store.updateFilters).toHaveBeenCalledWith({ page: 2 });

    component().updatePageSize('25');
    expect(store.updateFilters).toHaveBeenCalledWith({
      pageSize: 25,
      page: 1,
    });
  });

  it('emits sort filter updates from the table headers', () => {
    const sortButton: HTMLButtonElement =
      fixture.nativeElement.querySelector('thead button');

    sortButton.click();
    fixture.detectChanges();

    expect(store.updateFilters).toHaveBeenCalledWith({
      sortBy: 'id',
      sortDirection: 'asc',
      page: 1,
    });
  });

  it('confirms cancelable tasks and reports success', async () => {
    component().requestCancel(schedulesSignal()[0]);
    fixture.detectChanges();

    expect(fixture.nativeElement.textContent).toContain('Cancel task task_1?');

    component().confirmCancel();
    await Promise.resolve();

    expect(store.cancelTask).toHaveBeenCalledWith('task_1');
    expect(notifications.success).toHaveBeenCalledWith(
      'Task task_1 was canceled.',
    );
  });

  it('does not open cancel confirmation for completed tasks', () => {
    component().requestCancel(schedulesSignal()[1]);
    fixture.detectChanges();

    expect(component().taskPendingCancel()).toBeNull();
  });

  function component() {
    return fixture.componentInstance as unknown as {
      nextPage(): void;
      updatePageSize(value: string): void;
      requestCancel(task: ScheduleTask): void;
      confirmCancel(): void;
      taskPendingCancel(): ScheduleTask | null;
    };
  }
});
