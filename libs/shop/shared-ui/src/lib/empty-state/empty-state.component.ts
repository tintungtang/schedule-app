import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'shop-empty-state',
  imports: [CommonModule],
  template: `
    <section class="empty-state" [attr.aria-label]="title()">
      @if (icon()) {
        <div class="empty-state__icon" aria-hidden="true">{{ icon() }}</div>
      }
      <h2>{{ title() }}</h2>
      @if (message()) {
        <p>{{ message() }}</p>
      }
      @if (actionLabel()) {
        <button type="button" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </section>
  `,
  styles: `
    .empty-state {
      display: flex;
      flex-direction: column;
      align-items: center;
      justify-content: center;
      min-height: 220px;
      padding: 40px 24px;
      text-align: center;
      color: #3f3f46;
    }

    .empty-state__icon {
      display: grid;
      place-items: center;
      width: 48px;
      height: 48px;
      margin-bottom: 16px;
      border-radius: 50%;
      background: #f4f4f5;
      color: #52525b;
      font-size: 1.5rem;
      font-weight: 700;
    }

    h2 {
      margin: 0;
      font-size: 1.25rem;
      line-height: 1.3;
      color: #27272a;
    }

    p {
      max-width: 440px;
      margin: 8px 0 0;
      color: #71717a;
      line-height: 1.5;
    }

    button {
      margin-top: 20px;
      border: none;
      border-radius: 6px;
      background: #3498db;
      color: white;
      padding: 10px 16px;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    button:hover {
      background: #2980b9;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class EmptyStateComponent {
  readonly title = input.required<string>();
  readonly message = input<string>();
  readonly icon = input<string>();
  readonly actionLabel = input<string>();
  readonly action = output<void>();
}
