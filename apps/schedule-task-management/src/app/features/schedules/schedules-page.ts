import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  DataTable,
  DataTableCellDirective,
  DataTableColumn,
  TableSortChange,
} from '../../shared/data-table';
import {
  ScheduleTask,
  ScheduleTaskSortBy,
  TaskStatus,
  TaskType,
} from '../../models/schedule-task.model';
import { ScheduleStore } from '../../services/schedule.store';
import { StatusBadge } from '../../shared/status-badge';
import { ConfirmationDialog } from '../../shared/confirmation-dialog';
import { NotificationService } from '../../shared/notification.service';

@Component({
  imports: [
    ConfirmationDialog,
    DataTable,
    DataTableCellDirective,
    RouterLink,
    StatusBadge,
  ],
  templateUrl: './schedules-page.html',
  styleUrl: './schedules-page.scss',
})
export class SchedulesPage {
  protected readonly schedules = inject(ScheduleStore);
  private readonly notifications = inject(NotificationService);
  protected readonly taskStatuses = Object.values(TaskStatus).filter(
    (status) => status !== TaskStatus.CANCELLED,
  );
  protected readonly taskTypes = Object.values(TaskType);
  protected readonly pageSizeOptions = [10, 25, 50];
  protected readonly columns: DataTableColumn[] = [
    { id: 'id', label: 'Task ID', sortable: true },
    { id: 'type', label: 'Task Type', sortable: true },
    { id: 'status', label: 'Status', sortable: true },
    { id: 'scheduleAt', label: 'Schedule Time', sortable: true },
    { id: 'retryCount', label: 'Retry Count', sortable: true },
    { id: 'createdAt', label: 'Created Date', sortable: true },
    { id: 'actions', label: 'Actions' },
  ];

  protected readonly filters = this.schedules.filters;
  protected readonly taskPendingCancel = signal<ScheduleTask | null>(null);

  protected readonly pagination = computed(() => this.schedules.pagination());
  protected readonly canGoPrevious = computed(() => this.filters().page > 1);
  protected readonly canGoNext = computed(
    () => this.filters().page < Math.max(this.pagination().totalPages, 1),
  );
  protected readonly rangeStart = computed(() =>
    this.pagination().total === 0
      ? 0
      : (this.pagination().page - 1) * this.pagination().pageSize + 1,
  );
  protected readonly rangeEnd = computed(() =>
    Math.min(
      this.pagination().page * this.pagination().pageSize,
      this.pagination().total,
    ),
  );

  constructor() {
    effect((onCleanup) => {
      const filters = this.filters();
      const delay = filters.search ? 300 : 0;
      let isStale = false;
      const timeoutId = window.setTimeout(() => {
        void this.schedules.loadSchedules().catch(() => {
          if (!isStale) {
            this.schedules.setError('Unable to load schedules.');
          }
        });
      }, delay);

      onCleanup(() => {
        isStale = true;
        window.clearTimeout(timeoutId);
      });
    });
  }

  protected updateSearch(value: string) {
    this.schedules.updateFilters({ search: value, page: 1 });
  }

  protected updateStatus(value: string) {
    this.schedules.updateFilters({ status: value as TaskStatus | '', page: 1 });
  }

  protected updateType(value: string) {
    this.schedules.updateFilters({ type: value as TaskType | '', page: 1 });
  }

  protected updatePageSize(value: string) {
    this.schedules.updateFilters({ pageSize: Number(value), page: 1 });
  }

  protected updateSort(sort: TableSortChange) {
    this.schedules.updateFilters({
      sortBy: sort.sortBy as ScheduleTaskSortBy,
      sortDirection: sort.sortDirection,
      page: 1,
    });
  }

  protected previousPage() {
    if (this.canGoPrevious()) {
      this.schedules.updateFilters({ page: this.filters().page - 1 });
    }
  }

  protected nextPage() {
    if (this.canGoNext()) {
      this.schedules.updateFilters({ page: this.filters().page + 1 });
    }
  }

  protected taskId(row: unknown) {
    return (row as ScheduleTask).id;
  }

  protected scheduleTime(task: ScheduleTask) {
    return task.scheduleAt ?? task.cronExpr ?? 'Immediate';
  }

  protected retryCount(task: ScheduleTask) {
    return `${task.retryCount} / ${task.maxRetry}`;
  }

  protected formatDate(value: string | null) {
    if (!value) {
      return '-';
    }

    return new Intl.DateTimeFormat(undefined, {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(new Date(value));
  }

  protected requestCancel(task: ScheduleTask) {
    if (this.canCancel(task)) {
      this.taskPendingCancel.set(task);
    }
  }

  protected closeCancelDialog() {
    this.taskPendingCancel.set(null);
  }

  protected confirmCancel() {
    const task = this.taskPendingCancel();

    if (!task) {
      return;
    }

    this.closeCancelDialog();
    void this.schedules
      .cancelTask(task.id)
      .then(() => this.notifications.success(`Task ${task.id} was canceled.`))
      .catch(() => {
        const message = 'Unable to cancel schedule.';
        this.schedules.setError(message);
        this.notifications.error(message);
      });
  }

  protected canCancel(task: ScheduleTask) {
    return [TaskStatus.PENDING, TaskStatus.RETRYING].includes(task.status);
  }

  protected isCancelDisabled(task: ScheduleTask) {
    return !this.canCancel(task) || this.schedules.isCanceling(task.id);
  }
}
