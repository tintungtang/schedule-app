import { HttpClient } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { finalize, map, tap } from 'rxjs';

import {
  ApiResponse,
  CreateScheduleTaskRequest,
  ScheduleTask,
  TaskStatus,
} from '../models/schedule-task.model';

@Injectable({
  providedIn: 'root',
})
export class ScheduleService {
  private readonly http = inject(HttpClient);
  private readonly tasksSignal = signal<ScheduleTask[]>([]);
  private readonly selectedTaskSignal = signal<ScheduleTask | null>(null);
  private readonly loadingSignal = signal(false);
  private readonly errorSignal = signal<string | null>(null);

  readonly tasks = this.tasksSignal.asReadonly();
  readonly selectedTask = this.selectedTaskSignal.asReadonly();
  readonly loading = this.loadingSignal.asReadonly();
  readonly error = this.errorSignal.asReadonly();
  readonly totalTasks = computed(() => this.tasksSignal().length);
  readonly pendingTasks = computed(
    () => this.countByStatus('PENDING') + this.countByStatus('RETRYING'),
  );
  readonly runningTasks = computed(() => this.countByStatus('RUNNING'));
  readonly failedTasks = computed(() => this.countByStatus('FAILED'));

  loadSchedules() {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http.get<ApiResponse<ScheduleTask[]>>('/schedules').pipe(
      map((response) => response.data ?? []),
      tap((tasks) => this.tasksSignal.set(tasks)),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  loadSchedule(id: string) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http.get<ApiResponse<ScheduleTask>>(`/schedules/${id}`).pipe(
      map((response) => response.data ?? null),
      tap((task) => this.selectedTaskSignal.set(task)),
      finalize(() => this.loadingSignal.set(false)),
    );
  }

  createSchedule(payload: CreateScheduleTaskRequest) {
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http
      .post<ApiResponse<ScheduleTask>>('/schedules', payload)
      .pipe(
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
    this.loadingSignal.set(true);
    this.errorSignal.set(null);

    return this.http
      .patch<ApiResponse<ScheduleTask>>(`/schedules/${id}/cancel`, {})
      .pipe(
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
        finalize(() => this.loadingSignal.set(false)),
      );
  }

  setError(message: string) {
    this.errorSignal.set(message);
  }

  private countByStatus(status: TaskStatus) {
    return this.tasksSignal().filter((task) => task.status === status).length;
  }
}
