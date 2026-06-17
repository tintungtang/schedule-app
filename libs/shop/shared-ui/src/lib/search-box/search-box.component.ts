import {
  ChangeDetectionStrategy,
  Component,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'shop-search-box',
  imports: [CommonModule],
  template: `
    <form class="search-box" role="search" (submit)="submitSearch($event)">
      <label [attr.for]="inputId">{{ label() }}</label>
      <input
        [id]="inputId"
        type="search"
        [value]="value()"
        [placeholder]="placeholder()"
        [disabled]="disabled()"
        [attr.aria-label]="label()"
        (input)="updateSearch($any($event.target).value)"
      />
      @if (value()) {
        <button type="button" class="search-box__clear" (click)="clearSearch()">
          Clear
        </button>
      }
      <button type="submit" [disabled]="disabled()">Search</button>
    </form>
  `,
  styles: `
    .search-box {
      display: flex;
      align-items: center;
      gap: 8px;
      width: 100%;
    }

    label {
      position: absolute;
      width: 1px;
      height: 1px;
      overflow: hidden;
      clip: rect(0, 0, 0, 0);
      white-space: nowrap;
    }

    input {
      min-width: 0;
      min-height: 40px;
      flex: 1;
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      padding: 0 12px;
      font: inherit;
    }

    button {
      min-height: 40px;
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      background: white;
      color: #3f3f46;
      padding: 0 12px;
      font: inherit;
      font-weight: 600;
      cursor: pointer;
    }

    button[type='submit'] {
      border-color: #3498db;
      background: #3498db;
      color: white;
    }

    button:disabled,
    input:disabled {
      cursor: not-allowed;
      opacity: 0.6;
    }

    @media (max-width: 520px) {
      .search-box {
        flex-wrap: wrap;
      }

      input {
        flex-basis: 100%;
      }
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SearchBoxComponent {
  readonly value = input('');
  readonly placeholder = input('Search');
  readonly label = input('Search');
  readonly disabled = input(false);

  readonly valueChange = output<string>();
  readonly submitted = output<string>();
  readonly cleared = output<void>();

  readonly inputId = `search-box-${Math.random().toString(36).slice(2)}`;

  updateSearch(value: string): void {
    this.valueChange.emit(value);
  }

  submitSearch(event: SubmitEvent): void {
    event.preventDefault();
    this.submitted.emit(this.value());
  }

  clearSearch(): void {
    this.valueChange.emit('');
    this.cleared.emit();
  }
}
