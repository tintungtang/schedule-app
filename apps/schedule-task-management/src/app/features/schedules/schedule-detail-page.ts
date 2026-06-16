import { Component, computed, effect, inject } from '@angular/core';
import { JsonPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';

import { StatusBadge } from '../../shared/status-badge';
import { ScheduleService } from '../../services/schedule.service';

@Component({
  imports: [JsonPipe, RouterLink, StatusBadge],
  templateUrl: './schedule-detail-page.html',
  styleUrl: './schedule-detail-page.scss',
})
export class ScheduleDetailPage {
  private readonly route = inject(ActivatedRoute);
  protected readonly schedules = inject(ScheduleService);
  protected readonly task = computed(() => this.schedules.selectedTask());

  constructor() {
    effect(() => {
      const id = this.route.snapshot.paramMap.get('id');

      if (id) {
        this.schedules.loadSchedule(id).subscribe({
          error: () => this.schedules.setError('Unable to load schedule.'),
        });
      }
    });
  }

  protected cancelTask(id: string) {
    this.schedules.cancelSchedule(id).subscribe({
      error: () => this.schedules.setError('Unable to cancel schedule.'),
    });
  }
}
