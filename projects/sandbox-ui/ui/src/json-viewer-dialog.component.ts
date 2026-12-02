import {ChangeDetectionStrategy, Component, input, signal} from '@angular/core';
import {NgxJsonViewerModule} from 'ngx-json-viewer';
import {Dialog} from 'primeng/dialog';

/**
 * Modal dialog showing a JSON document as a collapsible tree. Place it once in
 * a template, grab it with `viewChild`, and call `open(text)` with the raw
 * JSON string. Text that does not parse is shown as `{error, raw}` rather than
 * failing.
 */
@Component({
  selector: 'sui-json-viewer-dialog',
  imports: [Dialog, NgxJsonViewerModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-dialog
      [header]="header()"
      [(visible)]="visible"
      [modal]="true"
      [style]="{width: '80vw', height: '80vh'}"
    >
      <div class="json-viewer-container">
        <ngx-json-viewer [json]="json()" [expanded]="true" />
      </div>
    </p-dialog>
  `,
  // The ngx-json-viewer palette follows the PrimeNG tokens, so it switches
  // with the light / dark scheme.
  styles: `
    .json-viewer-container {
      font-size: 0.85rem;
      max-height: calc(80vh - 100px);
      overflow-y: auto;
      --ngx-json-font-family: 'Cascadia Code', 'Fira Code', 'Consolas', monospace;
      --ngx-json-font-size: inherit;
      --ngx-json-key: var(--p-primary-color);
      --ngx-json-separator: var(--p-text-muted-color);
      --ngx-json-value: var(--p-text-color);
      --ngx-json-string: var(--p-green-500);
      --ngx-json-number: var(--p-cyan-500);
      --ngx-json-boolean: var(--p-purple-500);
      --ngx-json-date: var(--p-teal-500);
      --ngx-json-array: var(--p-text-muted-color);
      --ngx-json-object: var(--p-text-muted-color);
      --ngx-json-function: var(--p-text-muted-color);
      --ngx-json-null: var(--p-red-400);
      --ngx-json-null-bg: transparent;
      --ngx-json-undefined: var(--p-text-muted-color);
      --ngx-json-undefined-key: var(--p-text-muted-color);
      --ngx-json-toggler: var(--p-text-muted-color);
    }
  `,
})
export class JsonViewerDialogComponent {
  readonly header = input('JSON Viewer');

  readonly visible = signal(false);
  readonly json = signal<object>({});

  open(text: string): void {
    try {
      this.json.set(JSON.parse(text));
    } catch {
      this.json.set({error: 'Invalid JSON', raw: text});
    }
    this.visible.set(true);
  }
}
