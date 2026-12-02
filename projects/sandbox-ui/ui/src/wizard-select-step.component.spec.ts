import {Component, signal} from '@angular/core';
import {renderComponent} from '@cerbeor/sandbox-ui/testing';
import {DataColumn, DataRow} from './data-table.model';
import {WizardSelectStepComponent} from './wizard-select-step.component';

interface Row extends DataRow {
  name: string;
}

const COLUMNS: DataColumn[] = [{field: 'name', header: 'Name'}];
const ROWS: Row[] = [
  {id: 1, name: 'Acme Clinic'},
  {id: 2, name: 'Bay Hospital'},
];

@Component({
  imports: [WizardSelectStepComponent],
  template: `
    <sui-wizard-select-step
      description="Select a facility."
      [createLabel]="createLabel()"
      [chosenLabel]="chosenLabel()"
      hint="Pick an environment first."
      [blocked]="blocked()"
      [rows]="rows"
      [columns]="columns"
      (createClick)="creates = creates + 1"
      (rowSelect)="picked = $event"
    >
      @if (showContinue()) {
        <button class="continue">Continue</button>
      }
    </sui-wizard-select-step>
  `,
})
class HostComponent {
  readonly rows = ROWS;
  readonly columns = COLUMNS;
  readonly createLabel = signal<string | undefined>('New facility');
  readonly chosenLabel = signal<string | undefined>(undefined);
  readonly blocked = signal(false);
  readonly showContinue = signal(false);
  creates = 0;
  picked: Row | undefined;
}

describe('WizardSelectStepComponent', () => {
  it('shows the description and a table of the rows', async () => {
    const h = await renderComponent(HostComponent);

    expect(h.text('.step-header-row p')).toBe('Select a facility.');
    expect(h.queryAll('tbody tr').length).toBe(2);
  });

  it('reports the clicked row, typed', async () => {
    const h = await renderComponent(HostComponent);

    h.queryAll<HTMLElement>('tbody tr')[1].click();

    expect(h.component.picked?.name).toBe('Bay Hospital');
  });

  it('offers the create button only when labelled', async () => {
    const h = await renderComponent(HostComponent);

    h.click('.step-header-row button');
    expect(h.component.creates).toBe(1);

    h.component.createLabel.set(undefined);
    h.detectChanges();
    expect(h.query('.step-header-row button')).toBeNull();
  });

  it('shows the current choice', async () => {
    const h = await renderComponent(HostComponent);
    expect(h.query('.chosen')).toBeNull();

    h.component.chosenLabel.set('Acme Clinic');
    h.detectChanges();

    expect(h.text('.chosen')).toBe('Selected: Acme Clinic');
  });

  it('replaces the table and the create button with the hint while blocked', async () => {
    const h = await renderComponent(HostComponent);
    h.component.blocked.set(true);
    h.detectChanges();

    expect(h.text('.hint')).toBe('Pick an environment first.');
    expect(h.query('sui-data-table')).toBeNull();
    expect(h.query('.step-header-row button')).toBeNull();
  });

  it('shows projected actions below the table', async () => {
    const h = await renderComponent(HostComponent);
    h.component.showContinue.set(true);
    h.detectChanges();

    const actions = h.query('.step-actions')!;
    expect(actions.querySelector('.continue')).not.toBeNull();
    expect(getComputedStyle(actions).display).toBe('flex');
  });

  it('hides the empty action bar when nothing is projected', async () => {
    const h = await renderComponent(HostComponent);

    expect(getComputedStyle(h.query('.step-actions')!).display).toBe('none');
  });
});
