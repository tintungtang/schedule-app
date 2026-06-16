import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';

import { ScheduleService } from '../../services/schedule.service';

@Component({
  imports: [RouterLink],
  templateUrl: './dashboard-page.html',
  styleUrl: './dashboard-page.scss',
})
export class DashboardPage {
  protected readonly schedules = inject(ScheduleService);
}
