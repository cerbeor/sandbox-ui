import {ChangeDetectionStrategy, Component, DestroyRef, inject, input, signal} from '@angular/core';
import {NgxJsonViewerModule} from 'ngx-json-viewer';
import {Button} from 'primeng/button';
import {Dialog} from 'primeng/dialog';

/** What the copy button says: ready, or how the last copy went. */
export type JsonCopyState = 'idle' | 'copied' | 'failed';

/** How long the button says "Copied" or "Copy failed" before it resets. */
const COPY_FEEDBACK_MS = 2000;

/**
 * Modal dialog showing a JSON document as a collapsible tree. Place it once in
 * a template, grab it with `viewChild`, and call `open(text)` with the raw
 * JSON string. Text that does not parse is shown as `{error, raw}` rather than
 * failing. "Copy to clipboard" copies the text exactly as given, valid JSON
 * or not.
 */
@Component({
  selector: 'sui-json-viewer-dialog',
  imports: [Dialog, Button, NgxJsonViewerModule],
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
      <ng-template #footer>
        <p-button
          [label]="copyState() === 'copied' ? 'Copied' : copyState() === 'failed' ? 'Copy failed' : 'Copy to clipboard'"
          [icon]="copyState() === 'copied' ? 'pi pi-check' : copyState() === 'failed' ? 'pi pi-times' : 'pi pi-copy'"
          [severity]="copyState() === 'failed' ? 'danger' : 'primary'"
          [outlined]="true"
          size="small"
          (onClick)="copy()"
        />
      </ng-template>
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
  /** The text last opened, as given: what the copy button copies. */
  readonly text = signal('');
  readonly copyState = signal<JsonCopyState>('idle');

  private resetTimer: ReturnType<typeof setTimeout> | undefined;

  constructor() {
    inject(DestroyRef).onDestroy(() => clearTimeout(this.resetTimer));
  }

  open(text: string): void {
    this.text.set(text);
    this.setCopyState('idle');
    try {
      this.json.set(JSON.parse(text));
    } catch {
      this.json.set({error: 'Invalid JSON', raw: text});
    }
    this.visible.set(true);
  }

  /** Copies the text as given; says "Copy failed" where the clipboard is unavailable or refuses. */
  async copy(): Promise<void> {
    try {
      if (!navigator.clipboard) throw new Error('No clipboard');
      await navigator.clipboard.writeText(this.text());
      this.setCopyState('copied');
    } catch {
      this.setCopyState('failed');
    }
  }

  private setCopyState(state: JsonCopyState): void {
    clearTimeout(this.resetTimer);
    this.copyState.set(state);
    if (state !== 'idle') this.resetTimer = setTimeout(() => this.copyState.set('idle'), COPY_FEEDBACK_MS);
  }
}
