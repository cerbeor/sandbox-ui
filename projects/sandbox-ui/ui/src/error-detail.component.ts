import {JsonPipe} from '@angular/common';
import {ChangeDetectionStrategy, Component, inject} from '@angular/core';
import {ButtonModule} from 'primeng/button';
import {CardModule} from 'primeng/card';
import {DynamicDialogConfig, DynamicDialogRef} from 'primeng/dynamicdialog';

/**
 * Dynamic dialog content showing the raw error payload returned by the
 * backend, typically opened from the global error toast (the error
 * interceptor puts the response body in the toast's `data`):
 *
 * ```ts
 * dialogService.open(ErrorDetailComponent, {header: 'Error Details', data: message.data});
 * ```
 */
@Component({
  selector: 'sui-error-detail',
  imports: [JsonPipe, CardModule, ButtonModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <p-card>
      <pre class="error-payload">{{ data | json }}</pre>
      <button pButton type="button" label="Close" class="p-button-text close" (click)="close()"></button>
    </p-card>
  `,
  styles: `
    .error-payload {
      white-space: pre-wrap;
      word-break: break-all;
    }
    .close {
      margin-top: 1rem;
    }
  `,
})
export class ErrorDetailComponent {
  private readonly ref = inject(DynamicDialogRef, {optional: true});

  readonly data: unknown = inject(DynamicDialogConfig).data ?? {};

  close(): void {
    this.ref?.close();
  }
}
