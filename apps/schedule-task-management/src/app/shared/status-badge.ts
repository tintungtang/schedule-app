import { Component, input } from '@angular/core';

import { TaskStatus } from '../models/schedule-task.model';

@Component({
  selector: 'app-status-badge',
  template: `<span class="status" [class]="status().toLowerCase()">{{
    status()
  }}</span>`,
  styleUrl: './status-badge.scss',
})
export class StatusBadge {
  readonly status = input.required<TaskStatus>();
}
