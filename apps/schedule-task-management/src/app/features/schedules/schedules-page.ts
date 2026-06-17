import { Component, computed, effect, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';

import {
  DataTable,
  DataTableCellDirective,
  DataTableColumn,
  TableSortChange,
} from '../../shared/data-table';
import {
  ListSchedulesRequest,
  ScheduleTask,
  TaskStatus,
  TaskType,
} from '../../models/schedule-task.model';
import { ScheduleService } from '../../services/schedule.service';
import { StatusBadge } from '../../shared/status-badge';
import { ConfirmationDialog } from '../../shared/confirmation-dialog';
import { NotificationService } from '../../shared/notification.service';

const DEFAULT_PAGE_SIZE = 10;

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
  protected readonly schedules = inject(ScheduleService);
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

  protected readonly search = signal('');
  protected readonly status = signal<TaskStatus | ''>('');
  protected readonly type = signal<TaskType | ''>('');
  protected readonly sortBy =
    signal<ListSchedulesRequest['sortBy']>('scheduleAt');
  protected readonly sortDirection =
    signal<ListSchedulesRequest['sortDirection']>('asc');
  protected readonly page = signal(1);
  protected readonly pageSize = signal(DEFAULT_PAGE_SIZE);
  protected readonly taskPendingCancel = signal<ScheduleTask | null>(null);

  protected readonly pagination = computed(() => this.schedules.pagination());
  protected readonly canGoPrevious = computed(() => this.page() > 1);
  protected readonly canGoNext = computed(
    () => this.page() < Math.max(this.pagination().totalPages, 1),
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

  private readonly request = computed<ListSchedulesRequest>(() => ({
    page: this.page(),
    pageSize: this.pageSize(),
    search: this.search().trim() || undefined,
    status: this.status() || undefined,
    type: this.type() || undefined,
    sortBy: this.sortBy(),
    sortDirection: this.sortDirection(),
  }));

  constructor() {
    effect((onCleanup) => {
      const request = this.request();
      const delay = request.search ? 300 : 0;
      let subscription: { unsubscribe: () => void } | undefined;
      const timeoutId = window.setTimeout(() => {
        subscription = this.schedules.loadSchedules(request).subscribe({
          error: () => this.schedules.setError('Unable to load schedules.'),
        });
      }, delay);

      onCleanup(() => {
        window.clearTimeout(timeoutId);
        subscription?.unsubscribe();
      });
    });
  }

  protected updateSearch(value: string) {
    this.search.set(value);
    this.page.set(1);
  }

  protected updateStatus(value: string) {
    this.status.set(value as TaskStatus | '');
    this.page.set(1);
  }

  protected updateType(value: string) {
    this.type.set(value as TaskType | '');
    this.page.set(1);
  }

  protected updatePageSize(value: string) {
    this.pageSize.set(Number(value));
    this.page.set(1);
  }

  protected updateSort(sort: TableSortChange) {
    this.sortBy.set(sort.sortBy as ListSchedulesRequest['sortBy']);
    this.sortDirection.set(sort.sortDirection);
    this.page.set(1);
  }

  protected previousPage() {
    if (this.canGoPrevious()) {
      this.page.update((page) => page - 1);
    }
  }

  protected nextPage() {
    if (this.canGoNext()) {
      this.page.update((page) => page + 1);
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
}
