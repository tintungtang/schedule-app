import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export type StatusBadgeTone =
  | 'neutral'
  | 'success'
  | 'warning'
  | 'danger'
  | 'info';
export type StatusBadgeSize = 'sm' | 'md';

@Component({
  selector: 'shop-status-badge',
  imports: [CommonModule],
  template: `
    <span
      class="status-badge"
      [class]="badgeClasses()"
      [attr.aria-label]="ariaLabel() || label()"
    >
      @if (showDot()) {
        <span class="status-badge__dot" aria-hidden="true"></span>
      }
      {{ label() }}
    </span>
  `,
  styles: `
    .status-badge {
      display: inline-flex;
      align-items: center;
      gap: 6px;
      width: fit-content;
      border: 1px solid transparent;
      border-radius: 999px;
      font-weight: 600;
      line-height: 1;
      white-space: nowrap;
    }

    .status-badge--sm {
      min-height: 22px;
      padding: 3px 8px;
      font-size: 0.75rem;
    }

    .status-badge--md {
      min-height: 28px;
      padding: 5px 10px;
      font-size: 0.875rem;
    }

    .status-badge--neutral {
      background: #f4f4f5;
      border-color: #e4e4e7;
      color: #3f3f46;
    }

    .status-badge--success {
      background: #ecfdf3;
      border-color: #bbf7d0;
      color: #166534;
    }

    .status-badge--warning {
      background: #fffbeb;
      border-color: #fde68a;
      color: #92400e;
    }

    .status-badge--danger {
      background: #fef2f2;
      border-color: #fecaca;
      color: #991b1b;
    }

    .status-badge--info {
      background: #eff6ff;
      border-color: #bfdbfe;
      color: #1e40af;
    }

    .status-badge__dot {
      width: 7px;
      height: 7px;
      border-radius: 50%;
      background: currentColor;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class StatusBadgeComponent {
  readonly label = input.required<string>();
  readonly tone = input<StatusBadgeTone>('neutral');
  readonly size = input<StatusBadgeSize>('md');
  readonly showDot = input(false);
  readonly ariaLabel = input<string>();

  readonly badgeClasses = computed(
    () => `status-badge--${this.tone()} status-badge--${this.size()}`,
  );
}
