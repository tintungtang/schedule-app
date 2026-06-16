import { Component, effect, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { StatusBadge } from '../../shared/status-badge';
import { ScheduleService } from '../../services/schedule.service';

@Component({
  imports: [RouterLink, StatusBadge],
  templateUrl: './schedules-page.html',
  styleUrl: './schedules-page.scss',
})
export class SchedulesPage {
  protected readonly schedules = inject(ScheduleService);

  constructor() {
    effect(() => {
      if (this.schedules.tasks().length === 0) {
        this.schedules.loadSchedules().subscribe({
          error: () => this.schedules.setError('Unable to load schedules.'),
        });
      }
    });
  }
}
