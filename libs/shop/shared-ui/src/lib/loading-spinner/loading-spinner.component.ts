import {
  Component,
  ChangeDetectionStrategy,
  computed,
  input,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export type LoadingSpinnerSize = 'sm' | 'md' | 'lg';

@Component({
  selector: 'shop-loading-spinner',
  imports: [CommonModule],
  template: `
    <div
      class="spinner-container"
      [class]="containerClasses()"
      [attr.aria-label]="ariaLabel()"
      role="status"
    >
      <div class="spinner" aria-hidden="true"></div>
      @if (label()) {
        <p>{{ label() }}</p>
      }
    </div>
  `,
  styles: [
    `
      .spinner-container {
        display: flex;
        flex-direction: column;
        align-items: center;
        justify-content: center;
        gap: 12px;
        padding: 32px;
      }

      .spinner {
        width: 32px;
        height: 32px;
        border: 3px solid #e5e7eb;
        border-top-color: #3498db;
        border-radius: 50%;
        animation: spin 1s linear infinite;
      }

      .spinner-container--sm {
        padding: 16px;
      }

      .spinner-container--sm .spinner {
        width: 20px;
        height: 20px;
        border-width: 2px;
      }

      .spinner-container--lg {
        padding: 48px;
      }

      .spinner-container--lg .spinner {
        width: 44px;
        height: 44px;
        border-width: 4px;
      }

      @keyframes spin {
        0% {
          transform: rotate(0deg);
        }
        100% {
          transform: rotate(360deg);
        }
      }

      p {
        margin: 0;
        color: #666;
        font-size: 1rem;
      }
    `,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class LoadingSpinnerComponent {
  readonly label = input('Loading...');
  readonly size = input<LoadingSpinnerSize>('md');
  readonly ariaLabel = input('Loading');

  readonly containerClasses = computed(
    () => `spinner-container--${this.size()}`,
  );
}
