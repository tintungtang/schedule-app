import {
  Component,
  Directive,
  TemplateRef,
  computed,
  contentChildren,
  inject,
  input,
  output,
} from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';

export type TableSortDirection = 'asc' | 'desc';

export interface DataTableColumn {
  id: string;
  label: string;
  sortable?: boolean;
}

export interface TableSortChange {
  sortBy: string;
  sortDirection: TableSortDirection;
}

@Directive({
  selector: 'ng-template[appTableCell]',
})
export class DataTableCellDirective {
  readonly columnId = input.required<string>({ alias: 'appTableCell' });
  readonly template = inject<TemplateRef<{ $implicit: unknown }>>(TemplateRef);
}

@Component({
  selector: 'app-data-table',
  imports: [NgTemplateOutlet],
  templateUrl: './data-table.html',
  styleUrl: './data-table.scss',
})
export class DataTable {
  readonly columns = input.required<DataTableColumn[]>();
  readonly rows = input.required<unknown[]>();
  readonly rowId = input.required<(row: unknown) => string>();
  readonly sortBy = input<string | null>(null);
  readonly sortDirection = input<TableSortDirection>('asc');
  readonly loading = input(false);
  readonly emptyTitle = input('No records found');

  readonly sortChange = output<TableSortChange>();

  private readonly cellTemplates = contentChildren(DataTableCellDirective);
  protected readonly cellTemplateMap = computed(
    () =>
      new Map(
        this.cellTemplates().map((cellTemplate) => [
          cellTemplate.columnId(),
          cellTemplate.template,
        ]),
      ),
  );

  protected sort(column: DataTableColumn) {
    if (!column.sortable) {
      return;
    }

    const nextDirection =
      this.sortBy() === column.id && this.sortDirection() === 'asc'
        ? 'desc'
        : 'asc';

    this.sortChange.emit({
      sortBy: column.id,
      sortDirection: nextDirection,
    });
  }

  protected displayValue(row: unknown, column: DataTableColumn) {
    const value =
      row && typeof row === 'object'
        ? (row as Record<string, unknown>)[column.id]
        : undefined;

    if (value === null || value === undefined || value === '') {
      return '-';
    }

    return String(value);
  }
}
