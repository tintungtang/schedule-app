import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, tap, throwError } from 'rxjs';

import {
  CreateScheduleTaskRequest,
  ListSchedulesRequest,
  PaginationMeta,
  ScheduleTask,
  TaskStatus,
} from '../models/schedule-task.model';
import { ScheduleApiService } from './schedule-api.service';

@Injectable({
  providedIn: 'root',
})
export class ScheduleService {
  private readonly scheduleApi = inject(ScheduleApiService);
  private readonly tasksSignal = signal<ScheduleTask[]>([]);
  private readonly selectedTaskSignal = signal<ScheduleTask | null>(null);
  private readonly paginationSignal = signal<PaginationMeta>({
    page: 1,
    pageSize: 10,
    total: 0,
    totalPages: 0,
  });
  private readonly cancelingTaskIdsSignal = signal<ReadonlySet<string>>(
    new Set(),
  );
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly tasks = this.tasksSignal.asReadonly();
  readonly selectedTask = this.selectedTaskSignal.asReadonly();
  readonly pagination = this.paginationSignal.asReadonly();
  readonly cancelingTaskIds = this.cancelingTaskIdsSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly totalTasks = computed(() => this.tasksSignal().length);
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

  loadSchedules(
    request: ListSchedulesRequest = {
      page: 1,
      pageSize: 10,
      sortBy: 'scheduleAt',
      sortDirection: 'asc',
    },
  ) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.scheduleApi.listSchedules(request).pipe(
      tap((response) => {
        this.tasksSignal.set(response.data ?? []);
        this.paginationSignal.set(
          response.meta?.pagination ?? {
            page: request.page,
            pageSize: request.pageSize,
            total: response.data?.length ?? 0,
            totalPages: 1,
          },
        );
      }),
      map((response) => response.data ?? []),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  loadSchedule(id: string) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.scheduleApi.getSchedule({ id }).pipe(
      map((response) => response.data ?? null),
      tap((task) => this.selectedTaskSignal.set(task)),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  createSchedule(payload: CreateScheduleTaskRequest) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.scheduleApi.createSchedule(payload).pipe(
      map((response) => response.data),
      tap((task) => {
        if (task) {
          this.tasksSignal.update((tasks) => [task, ...tasks]);
        }
      }),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  cancelSchedule(id: string) {
    this.errorSignal.set(null);
    this.markCanceling(id, true);

    const previousTasks = this.tasksSignal();
    const previousSelectedTask = this.selectedTaskSignal();
    this.applyOptimisticCancel(id);

    return this.scheduleApi.cancelSchedule({ id }).pipe(
      map((response) => response.data),
      tap((task) => {
        if (!task) {
          return;
        }

        this.selectedTaskSignal.set(task);
        this.tasksSignal.update((tasks) =>
          tasks.map((current) => (current.id === task.id ? task : current)),
        );
      }),
      catchError((error: unknown) => {
        this.tasksSignal.set(previousTasks);
        this.selectedTaskSignal.set(previousSelectedTask);

        return throwError(() => error);
      }),
      finalize(() => this.markCanceling(id, false)),
    );
  }

  isCanceling(id: string) {
    return this.cancelingTaskIdsSignal().has(id);
  }

  setError(message: string) {
    this.errorSignal.set(message);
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

    this.tasksSignal.update((tasks) => tasks.map(updateTask));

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
    return this.tasksSignal().filter((task) => task.status === status).length;
  }
}
