import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {ButtonModule} from 'primeng/button';
import {TooltipModule} from 'primeng/tooltip';

/**
 * One button of a record's action bar. `A` is the app's union of action ids;
 * the bar emits the id and the host decides what it does.
 */
export interface RecordTool<A extends string = string> {
  action: A;
  label: string;
  /** PrimeIcons class, e.g. `pi pi-pencil`. */
  icon: string;
  tooltip: string;
  /** Icon-only text button; the label stays as the accessible name. */
  compact?: boolean;
  /** Not available yet: the button is disabled and its tooltip says so. */
  pending?: boolean;
}

/**
 * Row action bar, typically shown in a data table's expanded row. Tools are
 * declared as data; extra content is projected after the buttons.
 *
 * ```html
 * <sui-record-tools [tools]="patientTools" (toolSelect)="onTool($event)" />
 * ```
 */
@Component({
  selector: 'sui-record-tools',
  imports: [ButtonModule, TooltipModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="tools">
      @for (tool of tools(); track tool.action) {
        <p-button
          [label]="tool.compact ? undefined : tool.label"
          [icon]="tool.icon"
          size="small"
          [text]="tool.compact === true"
          [outlined]="!tool.compact"
          severity="secondary"
          [disabled]="tool.pending === true"
          [pTooltip]="tool.pending ? tool.tooltip + ' (' + pendingNote() + ')' : tool.tooltip"
          tooltipPosition="top"
          [ariaLabel]="tool.label"
          (onClick)="toolSelect.emit(tool.action)"
        />
      }
      <ng-content />
    </div>
  `,
  styles: `
    .tools {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 0.5rem;
      padding: 0.625rem 0.75rem;
    }
  `,
})
export class RecordToolsComponent<A extends string = string> {
  readonly tools = input.required<readonly RecordTool<A>[]>();
  /** Appended in brackets to the tooltip of pending tools. */
  readonly pendingNote = input('not implemented yet');

  readonly toolSelect = output<A>();
}
