import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export type ConfirmDialogTone = 'danger' | 'primary';

@Component({
  selector: 'shop-confirm-dialog',
  imports: [CommonModule],
  template: `
    @if (open()) {
      <div
        class="dialog-backdrop"
        role="button"
        tabindex="0"
        aria-label="Dismiss dialog"
        (click)="backdropClick($event)"
        (keyup.enter)="backdropClick($event)"
        (keyup.space)="backdropClick($event)"
      >
        <section
          class="dialog"
          role="dialog"
          aria-modal="true"
          [attr.aria-labelledby]="titleId"
        >
          <header>
            <h2 [id]="titleId">{{ title() }}</h2>
          </header>
          @if (message()) {
            <p>{{ message() }}</p>
          }
          <footer>
            <button
              type="button"
              class="button button--secondary"
              (click)="cancelled.emit()"
            >
              {{ cancelLabel() }}
            </button>
            <button
              type="button"
              class="button button--confirm"
              [class.button--danger]="tone() === 'danger'"
              [disabled]="confirmDisabled()"
              (click)="confirmed.emit()"
            >
              {{ confirmLabel() }}
            </button>
          </footer>
        </section>
      </div>
    }
  `,
  styles: `
    .dialog-backdrop {
      position: fixed;
      inset: 0;
      z-index: 1000;
      display: grid;
      place-items: center;
      padding: 24px;
      background: rgba(24, 24, 27, 0.52);
    }

    .dialog {
      width: min(100%, 440px);
      border-radius: 8px;
      background: white;
      box-shadow: 0 20px 45px rgba(0, 0, 0, 0.18);
      padding: 24px;
    }

    h2 {
      margin: 0;
      color: #27272a;
      font-size: 1.25rem;
      line-height: 1.3;
    }

    p {
      margin: 12px 0 0;
      color: #52525b;
      line-height: 1.5;
    }

    footer {
      display: flex;
      justify-content: flex-end;
      gap: 12px;
      margin-top: 24px;
    }

    .button {
      min-height: 38px;
      border-radius: 6px;
      border: 1px solid transparent;
      padding: 8px 14px;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    .button:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    .button--secondary {
      background: white;
      border-color: #d4d4d8;
      color: #3f3f46;
    }

    .button--confirm {
      background: #3498db;
      color: white;
    }

    .button--danger {
      background: #dc2626;
    }

    @media (max-width: 520px) {
      footer {
        flex-direction: column-reverse;
      }

      .button {
        width: 100%;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ConfirmDialogComponent {
  readonly open = input(false);
  readonly title = input.required<string>();
  readonly message = input<string>();
  readonly confirmLabel = input('Confirm');
  readonly cancelLabel = input('Cancel');
  readonly tone = input<ConfirmDialogTone>('primary');
  readonly closeOnBackdrop = input(true);
  readonly confirmDisabled = input(false);

  readonly confirmed = output<void>();
  readonly cancelled = output<void>();

  readonly titleId = `confirm-dialog-title-${Math.random().toString(36).slice(2)}`;

  backdropClick(event: MouseEvent | KeyboardEvent): void {
    if (event instanceof MouseEvent && event.target !== event.currentTarget) {
      return;
    }

    if (this.closeOnBackdrop()) {
      this.cancelled.emit();
    }
  }
}
