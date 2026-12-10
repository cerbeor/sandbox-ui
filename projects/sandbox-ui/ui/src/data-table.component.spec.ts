import {Component, signal, viewChild, ViewContainerRef} from '@angular/core';
import {renderComponent} from '@cerbeor/sandbox-ui/testing';
import {DataTableComponent} from './data-table.component';
import {DataColumn, DataRow, DataTableToolbarHost} from './data-table.model';

interface Row extends DataRow {
  name: string;
  code: string;
  count: number;
}

const COLUMNS: DataColumn[] = [
  {field: 'name', header: 'Name'},
  {field: 'code', header: 'Code', mono: true},
  {field: 'count', header: 'Count', noSort: true},
];

const ROWS: Row[] = [
  {id: 1, name: 'Zulu', code: 'Z1', count: 3},
  {id: 2, name: 'Alpha', code: 'A1', count: 1},
];

@Component({
  imports: [DataTableComponent],
  template: `
    <sui-data-table
      [rows]="rows()"
      [columns]="columns"
      [loading]="loading()"
      [activeId]="activeId()"
      [searchFields]="searchFields()"
      [emptyMessage]="'Nothing here.'"
      (rowSelect)="selected.set($event)"
    />
  `,
})
class PlainHost {
  readonly columns = COLUMNS;
  readonly rows = signal<Row[]>(ROWS);
  readonly loading = signal(false);
  readonly activeId = signal(-1);
  readonly searchFields = signal<string[]>(['name']);
  readonly selected = signal<Row | undefined>(undefined);
}

describe('DataTableComponent', () => {
  it('renders a header per column', async () => {
    const h = await renderComponent(PlainHost);

    const headers = h.queryAll<HTMLElement>('thead th').map((t) => t.textContent?.trim());
    expect(headers).toEqual(['Name', 'Code', 'Count']);
  });

  it('renders row values without a cell template', async () => {
    const h = await renderComponent(PlainHost);

    const first = h.queryAll<HTMLElement>('tbody tr')[0];
    expect(first.textContent).toContain('Zulu');
    expect(first.textContent).toContain('Z1');
  });

  it('shows an em dash for an absent value', async () => {
    const h = await renderComponent(PlainHost);
    h.component.rows.set([{id: 3, name: '', code: 'C', count: 0} as Row]);
    h.detectChanges();

    expect(h.queryAll<HTMLElement>('tbody tr')[0].textContent).toContain('—');
  });

  it('marks sortable columns, and skips those that opt out', async () => {
    const h = await renderComponent(PlainHost);

    const sortable = h
      .queryAll<HTMLElement>('thead th.p-datatable-sortable-column')
      .map((t) => t.textContent?.trim());

    expect(sortable).toEqual(['Name', 'Code']);
  });

  it('emits the clicked row', async () => {
    const h = await renderComponent(PlainHost);

    h.queryAll<HTMLElement>('tbody tr')[1]?.click();
    h.detectChanges();

    expect(h.component.selected()?.id).toBe(2);
  });

  it('highlights the active row', async () => {
    const h = await renderComponent(PlainHost);
    h.component.activeId.set(2);
    h.detectChanges();

    const active = h.queryAll<HTMLElement>('tbody tr.data-row--active');
    expect(active.length).toBe(1);
    expect(active[0].textContent).toContain('Alpha');
  });

  it('shows the empty message when there are no rows', async () => {
    const h = await renderComponent(PlainHost);
    h.component.rows.set([]);
    h.detectChanges();

    expect(h.text('.empty')).toBe('Nothing here.');
  });

  it('shows a loading message instead while loading', async () => {
    const h = await renderComponent(PlainHost);
    h.component.rows.set([]);
    h.component.loading.set(true);
    h.detectChanges();

    expect(h.text('.empty')).toBe('Loading…');
  });

  it('offers a search box only when fields are searchable', async () => {
    const h = await renderComponent(PlainHost);
    expect(h.query('input[type="search"]')).not.toBeNull();

    h.component.searchFields.set([]);
    h.detectChanges();

    expect(h.query('input[type="search"]')).toBeNull();
  });
});

@Component({
  imports: [DataTableComponent],
  template: `
    <sui-data-table [rows]="rows" [columns]="columns" [searchFields]="[]" [activeId]="activeId()" (rowSelect)="activeId.set($event.id)">
      <ng-template #cell let-row let-column="column">
        @if (column.field === 'name') {
          <strong class="custom">{{ row.name }}!</strong>
        } @else {
          {{ row[column.field] }}
        }
      </ng-template>
      <ng-template #expansion let-row>
        <span class="expanded">tools for {{ row.name }}</span>
      </ng-template>
    </sui-data-table>
  `,
})
class TemplatedHost {
  readonly columns = COLUMNS;
  readonly rows = ROWS;
  readonly activeId = signal(-1);
}

describe('DataTableComponent with templates', () => {
  it('renders cells through the supplied template', async () => {
    const h = await renderComponent(TemplatedHost);

    expect(h.text('.custom')).toBe('Zulu!');
  });

  it('adds a toggle column when rows expand', async () => {
    const h = await renderComponent(TemplatedHost);

    // One extra header cell for the toggler.
    expect(h.queryAll('thead th').length).toBe(COLUMNS.length + 1);
    expect(h.query('button[aria-label="Toggle actions"]')).not.toBeNull();
  });

  it('renders the expansion template when the active row is selected', async () => {
    const h = await renderComponent(TemplatedHost);

    // Expansion now follows activeId, which follows rowSelect.
    h.queryAll<HTMLButtonElement>('button[aria-label="Toggle actions"]')[0]?.click();
    h.detectChanges();

    expect(h.text('.expanded')).toBe('tools for Zulu');
  });

  it('renders the expansion when the row itself is clicked', async () => {
    const h = await renderComponent(TemplatedHost);

    h.queryAll<HTMLElement>('tbody tr')[1]?.click();
    h.detectChanges();

    expect(h.text('.expanded')).toBe('tools for Alpha');
  });
});

@Component({
  imports: [DataTableComponent],
  template: `
    <sui-data-table [rows]="rows()" [columns]="columns" [activeId]="activeId()" (rowSelect)="selected.set($event)">
      <ng-template #actions let-row>
        <button class="view" (click)="viewed.set(row)">View {{ row.name }}</button>
      </ng-template>
      <ng-template #expansion let-row>
        <span class="expanded">tools for {{ row.name }}</span>
      </ng-template>
    </sui-data-table>
  `,
})
class ActionsHost {
  readonly columns = COLUMNS;
  readonly rows = signal<Row[]>(ROWS);
  readonly activeId = signal(-1);
  readonly selected = signal<Row | undefined>(undefined);
  readonly viewed = signal<Row | undefined>(undefined);
}

describe('DataTableComponent with row actions', () => {
  it('renders the actions of each row in a last column, without header text or sorting', async () => {
    const h = await renderComponent(ActionsHost);

    const headers = h.queryAll<HTMLElement>('thead th');
    // toggle column, the declared columns, then the actions column
    expect(headers.length).toBe(COLUMNS.length + 2);
    const last = headers[headers.length - 1];
    expect(last.querySelector('p-sorticon')).toBeNull();
    expect(last.textContent?.trim()).toBe('Actions');
    expect(h.queryAll<HTMLElement>('tbody tr td:last-child .view').map((b) => b.textContent?.trim()))
      .toEqual(['View Zulu', 'View Alpha']);
  });

  it('runs an action without selecting or expanding its row', async () => {
    const h = await renderComponent(ActionsHost);

    h.queryAll<HTMLButtonElement>('.view')[1].click();
    h.detectChanges();

    expect(h.component.viewed()?.name).toBe('Alpha');
    expect(h.component.selected()).toBeUndefined();
    expect(h.query('.expanded')).toBeNull();
  });

  it('still selects and expands the row on a click elsewhere', async () => {
    const h = await renderComponent(ActionsHost);

    h.queryAll<HTMLElement>('tbody tr')[1].click();
    h.detectChanges();

    expect(h.component.selected()?.name).toBe('Alpha');
    expect(h.text('.expanded')).toBe('tools for Alpha');
  });

  it('spans the expansion and the empty message across the actions column too', async () => {
    const h = await renderComponent(ActionsHost);
    h.queryAll<HTMLElement>('tbody tr')[0].click();
    h.detectChanges();

    expect(h.query('.detail-row td')?.getAttribute('colspan')).toBe(String(COLUMNS.length + 2));

    h.component.rows.set([]);
    h.detectChanges();
    expect(h.query('.empty')?.getAttribute('colspan')).toBe(String(COLUMNS.length + 2));
  });
});

@Component({
  imports: [DataTableComponent],
  template: `
    <sui-data-table [rows]="rows()" [columns]="columns" [searchFields]="['name']" [pageSize]="5">
      <button toolbar class="add">Add</button>
    </sui-data-table>
  `,
})
class PagedHost {
  readonly columns = COLUMNS;
  readonly rows = signal<Row[]>(
    Array.from({length: 12}, (_, i) => ({id: i + 1, name: `Row ${i + 1}`, code: `C${i + 1}`, count: i})),
  );
}

describe('DataTableComponent paging and search', () => {
  it('projects toolbar content before the search box', async () => {
    const h = await renderComponent(PagedHost);

    expect(h.query('.table-toolbar .add')).not.toBeNull();
  });

  it('pages rows once there are more than a page', async () => {
    const h = await renderComponent(PagedHost);

    expect(h.queryAll('tbody tr').length).toBe(5);
    expect(h.query('.p-paginator')).not.toBeNull();
  });

  it('drops the paginator when everything fits on a page', async () => {
    const h = await renderComponent(PagedHost);
    h.component.rows.update((rows) => rows.slice(0, 5));
    h.detectChanges();

    expect(h.query('.p-paginator')).toBeNull();
  });

  it('says no row matches when the search hides them all, rather than the empty message', async () => {
    const h = await renderComponent(PagedHost);
    const input = h.query<HTMLInputElement>('input[type="search"]')!;

    input.value = 'no such row';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    await h.fixture.whenStable();
    h.detectChanges();
    expect(h.text('td.empty')).toBe('No match for this search.');

    input.value = '';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    await h.fixture.whenStable();
    h.detectChanges();
    expect(h.query('td.empty')).toBeNull();
  });

  it('filters rows on the searchable fields', async () => {
    const h = await renderComponent(PagedHost);
    const input = h.query<HTMLInputElement>('input[type="search"]')!;

    input.value = 'Row 11';
    input.dispatchEvent(new Event('input'));
    // p-table debounces filtering by its filterDelay (300 ms).
    await new Promise((resolve) => setTimeout(resolve, 350));
    await h.fixture.whenStable();
    h.detectChanges();

    const rows = h.queryAll<HTMLElement>('tbody tr').map((r) => r.textContent);
    expect(rows.length).toBe(1);
    expect(rows[0]).toContain('C11');
  });
});

/** A card that shows its tables' toolbars in its header, as an app's dashboard panel does. */
@Component({
  selector: 'test-card',
  providers: [{provide: DataTableToolbarHost, useExisting: CardHost}],
  template: `
    <header class="card-header"><ng-container #toolbars /></header>
    <div class="card-body"><ng-content /></div>
  `,
})
class CardHost extends DataTableToolbarHost {
  private readonly toolbars = viewChild.required('toolbars', {read: ViewContainerRef});
  toolbarContainer(): ViewContainerRef {
    return this.toolbars();
  }
}

@Component({
  imports: [CardHost, DataTableComponent],
  template: `
    <test-card>
      @if (shown()) {
        <sui-data-table [rows]="rows" [columns]="columns" [searchFields]="['name']" searchPlaceholder="Search things">
          <button toolbar class="add" autofocus>Add</button>
        </sui-data-table>
      }
    </test-card>
  `,
})
class CardTableHost {
  readonly columns = COLUMNS;
  readonly rows = ROWS;
  readonly shown = signal(true);
}

describe('DataTableComponent in a toolbar host', () => {
  it("shows its toolbar and search box in the host's header, and no caption above the rows", async () => {
    const h = await renderComponent(CardTableHost);
    h.detectChanges();

    expect(h.query('.card-header .table-toolbar.table-toolbar--hosted .add')).not.toBeNull();
    expect(h.query('.card-header input[type="search"]')?.getAttribute('aria-label')).toBe('Search things');
    expect(h.query('.card-body .table-toolbar')).toBeNull();
    expect(h.query('.card-body .p-datatable-header')).toBeNull();
  });

  it('still filters its rows from the search box in the header', async () => {
    const h = await renderComponent(CardTableHost);
    h.detectChanges();
    const input = h.query<HTMLInputElement>('.card-header input[type="search"]')!;

    input.value = 'Zulu';
    input.dispatchEvent(new Event('input'));
    await new Promise((resolve) => setTimeout(resolve, 350));
    await h.fixture.whenStable();
    h.detectChanges();

    expect(h.queryAll('.card-body tbody tr').length).toBe(1);
  });

  it("does not carry autofocus into the header (PrimeNG's buttons all have it), so nothing grabs focus on load", async () => {
    const h = await renderComponent(CardTableHost);
    h.detectChanges();

    expect(h.query('.card-header .add')?.hasAttribute('autofocus')).toBeFalse();
  });

  it('takes its toolbar back from the host when it goes away', async () => {
    const h = await renderComponent(CardTableHost);
    h.detectChanges();
    h.component.shown.set(false);
    h.detectChanges();

    expect(h.query('.card-header .table-toolbar')).toBeNull();
  });
});

describe('DataTableComponent without a toolbar host', () => {
  it('keeps its toolbar above the rows', async () => {
    const h = await renderComponent(PagedHost);

    expect(h.query('.p-datatable-header .table-toolbar .add')).not.toBeNull();
    expect(h.query('.table-toolbar--hosted')).toBeNull();
  });
});
