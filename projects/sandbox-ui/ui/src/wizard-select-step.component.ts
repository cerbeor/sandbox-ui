import {ChangeDetectionStrategy, Component, input, output} from '@angular/core';
import {ButtonModule} from 'primeng/button';
import {DataTableComponent} from './data-table.component';
import {DataColumn, DataRow} from './data-table.model';

/**
 * One "select or create" step of a wizard: a description with an optional
 * "New …" button, a "Selected: …" line, and a data table whose row click
 * picks the record. While `blocked`, the table gives way to `hint` (e.g.
 * "Pick a facility first.").
 *
 * Presentation only: the host owns the stepper, the create dialog and what a
 * selection does. Content projected into the component (Skip / Continue
 * buttons) is shown below the table.
 *
 * ```html
 * <sui-wizard-select-step description="Select a patient." createLabel="New patient"
 *     [rows]="patientRows()" [columns]="patientCols"
 *     (createClick)="openCreate()" (rowSelect)="pick($event); activateCallback(5)">
 *   <p-button label="Continue" (onClick)="activateCallback(5)" />
 * </sui-wizard-select-step>
 * ```
 */
@Component({
  selector: 'sui-wizard-select-step',
  imports: [ButtonModule, DataTableComponent],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="step-panel">
      <div class="step-header-row">
        <p>{{ description() }}</p>
        @if (createLabel() && !blocked()) {
          <p-button
            [label]="createLabel()!"
            icon="pi pi-plus"
            severity="secondary"
            [outlined]="true"
            size="small"
            (onClick)="createClick.emit()"
          />
        }
      </div>

      @if (chosenLabel()) {
        <p class="chosen">
          Selected: <strong>{{ chosenLabel() }}</strong>
        </p>
      }

      @if (blocked()) {
        <p class="hint">{{ hint() }}</p>
      } @else {
        <sui-data-table
          [rows]="rows()"
          [columns]="columns()"
          [loading]="loading()"
          (rowSelect)="rowSelect.emit($event)"
        />
        <div class="step-actions"><ng-content /></div>
      }
    </div>
  `,
  styles: `
    .step-panel {
      display: flex;
      flex-direction: column;
      gap: 1rem;
      padding: 1rem 0;
    }
    .step-header-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 1rem;
      flex-wrap: wrap;
    }
    .step-header-row p {
      margin: 0;
    }
    .step-actions {
      display: flex;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .step-actions:empty {
      display: none;
    }
    .chosen {
      font-size: 0.9rem;
    }
    .hint {
      color: var(--p-text-muted-color);
      font-size: 0.9rem;
    }
  `,
})
export class WizardSelectStepComponent<T extends DataRow = DataRow> {
  readonly description = input.required<string>();
  /** Label of the "New …" button in the header; no button when unset. */
  readonly createLabel = input<string | undefined>(undefined);
  /** "Selected: …" line under the header; hidden when unset. */
  readonly chosenLabel = input<string | undefined>(undefined);
  /** Replaces the table (and the create button) with `hint`. */
  readonly blocked = input(false);
  readonly hint = input<string | undefined>(undefined);

  readonly rows = input.required<T[]>();
  readonly columns = input.required<readonly DataColumn[]>();
  readonly loading = input(false);

  readonly createClick = output<void>();
  readonly rowSelect = output<T>();
}
