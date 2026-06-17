import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'shop-pagination',
  imports: [CommonModule],
  template: `
    <nav class="pagination" [attr.aria-label]="ariaLabel()">
      <div class="pagination__summary">{{ summaryText() }}</div>
      <div class="pagination__controls">
        <button
          type="button"
          [disabled]="currentPage() <= 1"
          (click)="goToPage(currentPage() - 1)"
          aria-label="Previous page"
        >
          Prev
        </button>
        @for (page of visiblePages(); track page) {
          <button
            type="button"
            [class.active]="page === currentPage()"
            [attr.aria-current]="page === currentPage() ? 'page' : null"
            (click)="goToPage(page)"
          >
            {{ page }}
          </button>
        }
        <button
          type="button"
          [disabled]="currentPage() >= totalPages()"
          (click)="goToPage(currentPage() + 1)"
          aria-label="Next page"
        >
          Next
        </button>
      </div>
      @if (pageSizeOptions().length > 0) {
        <label>
          <span>Rows</span>
          <select
            [value]="pageSize()"
            (change)="changePageSize($any($event.target).value)"
          >
            @for (size of pageSizeOptions(); track size) {
              <option [value]="size">{{ size }}</option>
            }
          </select>
        </label>
      }
    </nav>
  `,
  styles: `
    .pagination {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 16px;
      flex-wrap: wrap;
      color: #3f3f46;
    }

    .pagination__summary {
      color: #71717a;
      font-size: 0.9rem;
    }

    .pagination__controls {
      display: flex;
      align-items: center;
      gap: 6px;
    }

    button,
    select {
      min-height: 34px;
      border: 1px solid #d4d4d8;
      border-radius: 6px;
      background: white;
      color: #3f3f46;
      font: inherit;
    }

    button {
      min-width: 34px;
      padding: 0 10px;
      cursor: pointer;
    }

    button.active {
      border-color: #3498db;
      background: #3498db;
      color: white;
    }

    button:disabled {
      cursor: not-allowed;
      opacity: 0.45;
    }

    label {
      display: flex;
      align-items: center;
      gap: 8px;
      color: #71717a;
      font-size: 0.9rem;
    }

    select {
      padding: 0 8px;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class PaginationComponent {
  readonly currentPage = input(1);
  readonly pageSize = input(10);
  readonly totalItems = input(0);
  readonly maxVisiblePages = input(5);
  readonly pageSizeOptions = input<readonly number[]>([]);
  readonly ariaLabel = input('Pagination');

  readonly pageChange = output<number>();
  readonly pageSizeChange = output<number>();

  readonly totalPages = computed(() =>
    Math.max(1, Math.ceil(this.totalItems() / this.pageSize())),
  );

  readonly visiblePages = computed(() => {
    const totalPages = this.totalPages();
    const maxVisiblePages = Math.max(1, this.maxVisiblePages());
    const currentPage = Math.min(Math.max(1, this.currentPage()), totalPages);
    const halfWindow = Math.floor(maxVisiblePages / 2);
    const start = Math.max(
      1,
      Math.min(currentPage - halfWindow, totalPages - maxVisiblePages + 1),
    );
    const end = Math.min(totalPages, start + maxVisiblePages - 1);

    return Array.from({ length: end - start + 1 }, (_, index) => start + index);
  });

  readonly summaryText = computed(() => {
    const totalItems = this.totalItems();
    if (totalItems === 0) {
      return '0 items';
    }

    const start = (this.currentPage() - 1) * this.pageSize() + 1;
    const end = Math.min(start + this.pageSize() - 1, totalItems);
    return `${start}-${end} of ${totalItems}`;
  });

  goToPage(page: number): void {
    const nextPage = Math.min(Math.max(1, page), this.totalPages());
    if (nextPage !== this.currentPage()) {
      this.pageChange.emit(nextPage);
    }
  }

  changePageSize(value: string): void {
    const pageSize = Number(value);
    if (Number.isFinite(pageSize) && pageSize > 0) {
      this.pageSizeChange.emit(pageSize);
    }
  }
}
