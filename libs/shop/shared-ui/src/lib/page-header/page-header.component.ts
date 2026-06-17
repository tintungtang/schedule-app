import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'shop-page-header',
  imports: [CommonModule],
  template: `
    <header class="page-header">
      <div>
        @if (eyebrow()) {
          <p class="page-header__eyebrow">{{ eyebrow() }}</p>
        }
        <h1>{{ title() }}</h1>
        @if (subtitle()) {
          <p class="page-header__subtitle">{{ subtitle() }}</p>
        }
      </div>
      @if (actionLabel()) {
        <button type="button" (click)="action.emit()">
          {{ actionLabel() }}
        </button>
      }
    </header>
  `,
  styles: `
    .page-header {
      display: flex;
      align-items: flex-start;
      justify-content: space-between;
      gap: 24px;
      padding: 24px 0;
    }

    .page-header__eyebrow {
      margin: 0 0 6px;
      color: #3498db;
      font-size: 0.78rem;
      font-weight: 700;
      letter-spacing: 0;
      text-transform: uppercase;
    }

    h1 {
      margin: 0;
      color: #27272a;
      font-size: clamp(1.75rem, 3vw, 2.5rem);
      line-height: 1.1;
    }

    .page-header__subtitle {
      max-width: 680px;
      margin: 10px 0 0;
      color: #71717a;
      line-height: 1.5;
    }

    button {
      min-height: 40px;
      flex: 0 0 auto;
      border: none;
      border-radius: 6px;
      background: #3498db;
      color: white;
      padding: 0 16px;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    @media (max-width: 640px) {
      .page-header {
        flex-direction: column;
      }

      button {
        width: 100%;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PageHeaderComponent {
  readonly title = input.required<string>();
  readonly subtitle = input<string>();
  readonly eyebrow = input<string>();
  readonly actionLabel = input<string>();
  readonly action = output<void>();
}
