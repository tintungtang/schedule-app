import {
  Component,
  computed,
  inject,
  OnDestroy,
  OnInit,
  signal,
} from '@angular/core';
import { firstValueFrom } from 'rxjs';

import {
  ExecutionStatus,
  MonitoredTask,
  MonitoringSnapshot,
  RecentTaskExecution,
  TaskExecution,
  TaskStatus,
} from '../../models/schedule-task.model';
import { ScheduleApiService } from '../../services/schedule-api.service';
import { StatusBadge } from '../../shared/status-badge';

const REFRESH_INTERVAL_MS = 10_000;

const EMPTY_SNAPSHOT: MonitoringSnapshot = {
  runningTasks: [],
  failedTasks: [],
  recentExecutions: [],
};

@Component({
  imports: [StatusBadge],
  templateUrl: './monitoring-page.html',
  styleUrl: './monitoring-page.scss',
})
export class MonitoringPage implements OnInit, OnDestroy {
  private readonly scheduleApi = inject(ScheduleApiService);
  private refreshIntervalId: number | null = null;

  protected readonly snapshot = signal<MonitoringSnapshot>(EMPTY_SNAPSHOT);
  protected readonly loading = signal(true);
  protected readonly refreshing = signal(false);
  protected readonly error = signal<string | null>(null);
  protected readonly lastRefreshedAt = signal<Date | null>(null);

  protected readonly runningTasks = computed(
    () => this.snapshot().runningTasks,
  );
  protected readonly failedTasks = computed(() => this.snapshot().failedTasks);
  protected readonly recentExecutions = computed(
    () => this.snapshot().recentExecutions,
  );
  protected readonly hasActivity = computed(
    () =>
      this.runningTasks().length > 0 ||
      this.failedTasks().length > 0 ||
      this.recentExecutions().length > 0,
  );

  ngOnInit() {
    void this.loadSnapshot();
    this.refreshIntervalId = window.setInterval(() => {
      void this.loadSnapshot(true);
    }, REFRESH_INTERVAL_MS);
  }

  ngOnDestroy() {
    if (this.refreshIntervalId !== null) {
      window.clearInterval(this.refreshIntervalId);
    }
  }

  protected refreshNow() {
    void this.loadSnapshot(true);
  }

  protected latestExecution(task: MonitoredTask): TaskExecution | null {
    return task.executions[0] ?? null;
  }

  protected failureDetails(task: MonitoredTask) {
    const execution = this.latestExecution(task);

    return execution?.errorMessage ?? 'No failure details were recorded.';
  }

  protected retryInfo(task: MonitoredTask) {
    const remainingRetries = Math.max(task.maxRetry - task.retryCount, 0);

    if (task.status === TaskStatus.RETRYING && task.scheduleAt) {
      return `${task.retryCount} of ${task.maxRetry} attempted; next retry ${this.formatDate(task.scheduleAt)}`;
    }

    return `${task.retryCount} of ${task.maxRetry} attempted; ${remainingRetries} remaining`;
  }

  protected executionDuration(execution: RecentTaskExecution) {
    if (!execution.startedAt) {
      return '-';
    }

    const end = execution.finishedAt
      ? new Date(execution.finishedAt)
      : new Date();
    const seconds = Math.max(
      Math.round(
        (end.getTime() - new Date(execution.startedAt).getTime()) / 1000,
      ),
      0,
    );

    if (seconds < 60) {
      return `${seconds}s`;
    }

    return `${Math.floor(seconds / 60)}m ${seconds % 60}s`;
  }

  protected formatDate(value: string | Date | null) {
    if (!value) {
      return '-';
    }

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  protected isFailed(status: ExecutionStatus | TaskStatus) {
    return status === ExecutionStatus.FAILED || status === TaskStatus.FAILED;
  }

  private async loadSnapshot(isRefresh = false) {
    if (isRefresh) {
      this.refreshing.set(true);
    } else {
      this.loading.set(true);
    }
    this.error.set(null);

    try {
      const response = await firstValueFrom(
        this.scheduleApi.getMonitoringSnapshot(),
      );

      this.snapshot.set(response.data ?? EMPTY_SNAPSHOT);
      this.lastRefreshedAt.set(new Date());
    } catch {
      this.error.set('Unable to load monitoring data.');
    } finally {
      this.loading.set(false);
      this.refreshing.set(false);
    }
  }
}
