import { Component, computed, effect, inject, signal } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { StatusBadge } from '../../shared/status-badge';
import { ScheduleService } from '../../services/schedule.service';
import { ConfirmationDialog } from '../../shared/confirmation-dialog';
import {
  DataTable,
  DataTableCellDirective,
  DataTableColumn,
} from '../../shared/data-table';
import { NotificationService } from '../../shared/notification.service';
import {
  ScheduleTask,
  TaskExecution,
  TaskLog,
  TaskStatus,
} from '../../models/schedule-task.model';

type DetailTab = 'summary' | 'executions' | 'logs';

interface DetailTabItem {
  id: DetailTab;
  label: string;
}

@Component({
  imports: [
    ConfirmationDialog,
    DataTable,
    DataTableCellDirective,
    JsonPipe,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './schedule-detail-page.html',
  styleUrl: './schedule-detail-page.scss',
})
export class ScheduleDetailPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly schedules = inject(ScheduleService);
  private readonly notifications = inject(NotificationService);
  protected readonly task = computed(() => this.schedules.selectedTask());
  protected readonly activeTab = signal<DetailTab>('summary');
  protected readonly isCancelDialogOpen = signal(false);
  protected readonly tabs: DetailTabItem[] = [
    { id: 'summary', label: 'Summary' },
    { id: 'executions', label: 'Executions' },
    { id: 'logs', label: 'Logs' },
  ];
  protected readonly executionColumns: DataTableColumn[] = [
    { id: 'startedAt', label: 'Execution Start' },
    { id: 'finishedAt', label: 'Execution End' },
    { id: 'duration', label: 'Duration' },
    { id: 'status', label: 'Status' },
  ];
  protected readonly logColumns: DataTableColumn[] = [
    { id: 'correlationId', label: 'Correlation ID' },
    { id: 'message', label: 'Message' },
    { id: 'level', label: 'Level' },
    { id: 'createdAt', label: 'Timestamp' },
  ];
  protected readonly executions = computed(() => this.task()?.executions ?? []);
  protected readonly logs = computed(() => this.task()?.logs ?? []);

  constructor() {
    effect(() => {
      const id = this.route.snapshot.paramMap.get('id');

      if (id) {
        this.loadTask(id);
      }
    });
  }

  protected refresh() {
    const id = this.route.snapshot.paramMap.get('id');

    if (id) {
      this.loadTask(id);
    }
  }

  protected setTab(tab: DetailTab) {
    this.activeTab.set(tab);
  }

  protected requestCancelTask(task: ScheduleTask) {
    if (this.canCancel(task)) {
      this.isCancelDialogOpen.set(true);
    }
  }

  protected closeCancelDialog() {
    this.isCancelDialogOpen.set(false);
  }

  protected confirmCancelTask() {
    const task = this.task();

    if (!task) {
      return;
    }

    this.closeCancelDialog();
    this.schedules.cancelSchedule(task.id).subscribe({
      next: () =>
        this.notifications.success(`Task ${task.id} was canceled.`),
      error: () => {
        const message = 'Unable to cancel schedule.';
        this.schedules.setError(message);
        this.notifications.error(message);
      },
    });
  }

  protected canCancel(task: ScheduleTask) {
    return [TaskStatus.PENDING, TaskStatus.RETRYING].includes(task.status);
  }

  protected isCancelDisabled(task: ScheduleTask) {
    return !this.canCancel(task) || this.schedules.isCanceling(task.id);
  }

  protected scheduleTime(task: ScheduleTask) {
    return task.scheduleAt ?? task.cronExpr ?? 'Immediate';
  }

  protected retryCount(task: ScheduleTask) {
    return `${task.retryCount} / ${task.maxRetry}`;
  }

  protected executionId(row: unknown) {
    return (row as TaskExecution).id;
  }

  protected logId(row: unknown) {
    return (row as TaskLog).id;
  }

  protected formatDate(value: string | null) {
    if (!value) {
      return '-';
    }

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'medium',
    }).format(new Date(value));
  }

  protected duration(execution: TaskExecution) {
    if (!execution.startedAt || !execution.finishedAt) {
      return '-';
    }

    const durationMs =
      new Date(execution.finishedAt).getTime() -
      new Date(execution.startedAt).getTime();

    if (Number.isNaN(durationMs) || durationMs < 0) {
      return '-';
    }

    if (durationMs < 1000) {
      return `${durationMs} ms`;
    }

    const totalSeconds = Math.round(durationMs / 1000);
    const minutes = Math.floor(totalSeconds / 60);
    const seconds = totalSeconds % 60;

    return minutes > 0 ? `${minutes}m ${seconds}s` : `${seconds}s`;
  }

  private loadTask(id: string) {
    this.schedules.loadSchedule(id).subscribe({
      error: () => this.schedules.setError('Unable to load schedule.'),
    });
  }
}
