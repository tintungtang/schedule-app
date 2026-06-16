import { Component, computed, inject, OnInit } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ScheduleService } from '../../services/schedule.service';

@Component({
  imports: [RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage implements OnInit {
  protected readonly schedules = inject(ScheduleService);
  protected readonly dashboardCards = computed(() => [
    {
      label: 'Total',
      title: 'Total Tasks',
      value: this.schedules.totalTasks(),
      tone: 'total',
    },
    {
      label: 'Pending',
      title: 'Pending Tasks',
      value: this.schedules.pendingTasks(),
      tone: 'pending',
    },
    {
      label: 'Running',
      title: 'Running Tasks',
      value: this.schedules.runningTasks(),
      tone: 'running',
    },
    {
      label: 'Success',
      title: 'Success Tasks',
      value: this.schedules.successTasks(),
      tone: 'success',
    },
    {
      label: 'Failed',
      title: 'Failed Tasks',
      value: this.schedules.failedTasks(),
      tone: 'failed',
    },
  ]);

  ngOnInit() {
    this.loadDashboard();
  }

  protected loadDashboard() {
    this.schedules.loadSchedules().subscribe({
      error: () => this.schedules.setError('Unable to load dashboard metrics.'),
    });
  }
}
