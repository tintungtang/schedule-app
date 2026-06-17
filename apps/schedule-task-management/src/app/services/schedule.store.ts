import { computed, inject, Injectable, signal } from '@angular/core';
import { firstValueFrom } from 'rxjs';

import {
  CreateScheduleTaskRequest,
  ListSchedulesRequest,
  PaginationMeta,
  ScheduleTask,
  ScheduleTaskSortBy,
  TaskStatus,
  TaskType,
} from '../models/schedule-task.model';
import { ScheduleApiService } from './schedule-api.service';

export interface ScheduleFilters {
  page: number;
  pageSize: number;
  search: string;
  status: TaskStatus | '';
  type: TaskType | '';
  sortBy: ScheduleTaskSortBy;
  sortDirection: 'asc' | 'desc';
}

const DEFAULT_FILTERS: ScheduleFilters = {
  page: 1,
  pageSize: 10,
  search: '',
  status: '',
  type: '',
  sortBy: 'scheduleAt',
  sortDirection: 'asc',
};

const DEFAULT_PAGINATION: PaginationMeta = {
  page: DEFAULT_FILTERS.page,
  pageSize: DEFAULT_FILTERS.pageSize,
  total: 0,
  totalPages: 0,
};

@Injectable({
  providedIn: 'root',
})
export class ScheduleStore {
  private readonly scheduleApi = inject(ScheduleApiService);
  private readonly schedulesSignal = signal<ScheduleTask[]>([]);
  private readonly selectedTaskSignal = signal<ScheduleTask | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);
  private readonly filtersSignal = signal<ScheduleFilters>(DEFAULT_FILTERS);
  private readonly paginationSignal = signal<PaginationMeta>(DEFAULT_PAGINATION);
  private readonly cancelingTaskIdsSignal = signal<ReadonlySet<string>>(
    new Set(),
  );
  private loadSchedulesRequestId = 0;

  readonly schedules = this.schedulesSignal.asReadonly();
  readonly selectedTask = this.selectedTaskSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly filters = this.filtersSignal.asReadonly();
  readonly pagination = this.paginationSignal.asReadonly();
  readonly cancelingTaskIds = this.cancelingTaskIdsSignal.asReadonly();

  readonly request = computed<ListSchedulesRequest>(() =>
    this.toListRequest(this.filtersSignal()),
  );
  readonly totalTasks = computed(() => this.schedulesSignal().length);
  readonly pendingTasks = computed(
    () =>
      this.countByStatus(TaskStatus.PENDING) +
      this.countByStatus(TaskStatus.RETRYING),
  );
  readonly runningTasks = computed(() =>
    this.countByStatus(TaskStatus.RUNNING),
  );
  readonly successTasks = computed(() =>
    this.countByStatus(TaskStatus.SUCCESS),
  );
  readonly failedTasks = computed(() => this.countByStatus(TaskStatus.FAILED));

  updateFilters(filters: Partial<ScheduleFilters>) {
    this.filtersSignal.update((current) => ({ ...current, ...filters }));
  }

  resetFilters(filters: Partial<ScheduleFilters> = {}) {
    this.filtersSignal.set({ ...DEFAULT_FILTERS, ...filters });
  }

  async loadSchedules(filters?: Partial<ScheduleFilters>) {
    if (filters) {
      this.updateFilters(filters);
    }

    const request = this.request();
    const requestId = ++this.loadSchedulesRequestId;
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const response = await firstValueFrom(
        this.scheduleApi.listSchedules(request),
      );
      const schedules = response.data ?? [];

      if (requestId === this.loadSchedulesRequestId) {
        this.schedulesSignal.set(schedules);
        this.paginationSignal.set(
          response.meta?.pagination ?? {
            page: request.page,
            pageSize: request.pageSize,
            total: schedules.length,
            totalPages: schedules.length > 0 ? 1 : 0,
          },
        );
      }

      return schedules;
    } catch (error) {
      if (requestId === this.loadSchedulesRequestId) {
        this.setError('Unable to load schedules.');
      }
      throw error;
    } finally {
      if (requestId === this.loadSchedulesRequestId) {
        this.loadingSignal.set(false);
      }
    }
  }

  async loadTask(id: string) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const response = await firstValueFrom(
        this.scheduleApi.getSchedule({ id }),
      );
      const task = response.data ?? null;

      this.selectedTaskSignal.set(task);

      return task;
    } catch (error) {
      this.setError('Unable to load schedule.');
      throw error;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async createTask(payload: CreateScheduleTaskRequest) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    try {
      const response = await firstValueFrom(
        this.scheduleApi.createSchedule(payload),
      );
      const task = response.data;

      if (task) {
        this.schedulesSignal.update((schedules) => [task, ...schedules]);
      }

      return task;
    } finally {
      this.loadingSignal.set(false);
    }
  }

  async cancelTask(id: string) {
    this.errorSignal.set(null);
    this.markCanceling(id, true);

    const previousSchedules = this.schedulesSignal();
    const previousSelectedTask = this.selectedTaskSignal();
    this.applyOptimisticCancel(id);

    try {
      const response = await firstValueFrom(
        this.scheduleApi.cancelSchedule({ id }),
      );
      const task = response.data;

      if (task) {
        this.selectedTaskSignal.set(task);
        this.schedulesSignal.update((schedules) =>
          schedules.map((current) => (current.id === task.id ? task : current)),
        );
      }

      return task;
    } catch (error) {
      this.schedulesSignal.set(previousSchedules);
      this.selectedTaskSignal.set(previousSelectedTask);
      throw error;
    } finally {
      this.markCanceling(id, false);
    }
  }

  isCanceling(id: string) {
    return this.cancelingTaskIdsSignal().has(id);
  }

  setError(message: string) {
    this.errorSignal.set(message);
  }

  private toListRequest(filters: ScheduleFilters): ListSchedulesRequest {
    return {
      page: filters.page,
      pageSize: filters.pageSize,
      search: filters.search.trim() || undefined,
      status: filters.status || undefined,
      type: filters.type || undefined,
      sortBy: filters.sortBy,
      sortDirection: filters.sortDirection,
    };
  }

  private applyOptimisticCancel(id: string) {
    const updateTask = (task: ScheduleTask) =>
      task.id === id
        ? {
            ...task,
            status: TaskStatus.CANCELED,
            updatedAt: new Date().toISOString(),
          }
        : task;
    const selectedTask = this.selectedTaskSignal();
    const optimisticTask =
      selectedTask?.id === id ? updateTask(selectedTask) : null;

    this.schedulesSignal.update((schedules) => schedules.map(updateTask));

    if (optimisticTask) {
      this.selectedTaskSignal.set(optimisticTask);
    }

    return optimisticTask;
  }

  private markCanceling(id: string, isCanceling: boolean) {
    this.cancelingTaskIdsSignal.update((ids) => {
      const nextIds = new Set(ids);

      if (isCanceling) {
        nextIds.add(id);
      } else {
        nextIds.delete(id);
      }

      return nextIds;
    });
  }

  private countByStatus(status: TaskStatus) {
    return this.schedulesSignal().filter((task) => task.status === status)
      .length;
  }
}
