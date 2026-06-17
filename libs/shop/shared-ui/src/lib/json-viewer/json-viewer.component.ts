import {
  ChangeDetectionStrategy,
  Component,
  computed,
  input,
  output,
} from '@angular/core';
import { CommonModule } from '@angular/common';

export type JsonPrimitive = string | number | boolean | null;
export type JsonValue = JsonPrimitive | JsonObject | JsonArray;
export interface JsonObject {
  readonly [key: string]: JsonValue;
}
export type JsonArray = readonly JsonValue[];

@Component({
  selector: 'shop-json-viewer',
  imports: [CommonModule],
  template: `
    <section class="json-viewer">
      <header>
        @if (title()) {
          <h2>{{ title() }}</h2>
        }
        @if (showCopy()) {
          <button type="button" (click)="copyRequested.emit(formattedJson())">
            Copy
          </button>
        }
      </header>
      <pre
        [attr.aria-label]="ariaLabel()"
      ><code>{{ formattedJson() }}</code></pre>
    </section>
  `,
  styles: `
    .json-viewer {
      overflow: hidden;
      border: 1px solid #e4e4e7;
      border-radius: 8px;
      background: #18181b;
    }

    header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      min-height: 42px;
      border-bottom: 1px solid #3f3f46;
      padding: 8px 12px;
      background: #27272a;
    }

    h2 {
      margin: 0;
      color: #fafafa;
      font-size: 0.9rem;
      line-height: 1.3;
    }

    button {
      min-height: 30px;
      border: 1px solid #52525b;
      border-radius: 6px;
      background: #3f3f46;
      color: #fafafa;
      padding: 0 10px;
      font: inherit;
      font-size: 0.85rem;
      cursor: pointer;
    }

    pre {
      max-height: var(--json-viewer-max-height, 420px);
      margin: 0;
      overflow: auto;
      padding: 16px;
      color: #e4e4e7;
      font-size: 0.875rem;
      line-height: 1.5;
      tab-size: 2;
    }

    code {
      font-family:
        ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas,
        'Liberation Mono', monospace;
      white-space: pre;
    }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class JsonViewerComponent {
  readonly value = input.required<JsonValue>();
  readonly title = input<string>();
  readonly indent = input(2);
  readonly showCopy = input(false);
  readonly ariaLabel = input('JSON content');

  readonly copyRequested = output<string>();

  readonly formattedJson = computed(() =>
    JSON.stringify(this.value(), null, this.indent()),
  );
}
