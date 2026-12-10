import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  contentChild,
  DestroyRef,
  inject,
  input,
  output,
  signal,
  TemplateRef,
  viewChild,
} from '@angular/core';
import {NgTemplateOutlet} from '@angular/common';
import {FormsModule} from '@angular/forms';
import {ButtonModule} from 'primeng/button';
import {IconFieldModule} from 'primeng/iconfield';
import {InputIconModule} from 'primeng/inputicon';
import {InputTextModule} from 'primeng/inputtext';
import {Table, TableModule} from 'primeng/table';
import {TooltipModule} from 'primeng/tooltip';
import {DataColumn, DataRow, DataTableToolbarHost} from './data-table.model';

/**
 * The scaffolding every list shares: toolbar, search, sorting, paginator,
 * loading and empty states, and optional row expansion.
 *
 * Columns are declared as data; a page supplies a `#cell` template only
 * where a plain value will not do, and `#expansion` when rows expand.
 * Cells fall back to `row[column.field]`. Content marked `toolbar` is
 * projected at the start of the toolbar.
 *
 * Rows expand from their toggle (or a click on the row), and the row whose id
 * is `activeId` is always expanded, so a page can tie expansion to selection.
 *
 * An `#actions` template adds a last, unsortable column rendering it for each
 * row, for buttons such as "view". Clicks in that column neither select nor
 * expand the row.
 *
 * Inside a container that provides DataTableToolbarHost (a card, say), the
 * toolbar and search box are shown by that host, e.g. in the card's header,
 * rather than above the rows.
 */
@Component({
  selector: 'sui-data-table',
  imports: [
    NgTemplateOutlet,
    FormsModule,
    ButtonModule,
    IconFieldModule,
    InputIconModule,
    InputTextModule,
    TableModule,
    TooltipModule,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <!-- The toolbar: above the rows, or wherever a DataTableToolbarHost shows it. -->
    <ng-template #toolbar>
      <div class="table-toolbar" [class.table-toolbar--hosted]="hosted">
        <ng-content select="[toolbar]" />
        @if (!hosted) {
          <span class="toolbar-spacer"></span>
        }
        @if (searchFields().length) {
          <p-iconfield iconPosition="left">
            <p-inputicon styleClass="pi pi-search" />
            <input
              pInputText
              type="search"
              [pSize]="hosted ? 'small' : undefined"
              [placeholder]="searchPlaceholder()"
              [attr.aria-label]="searchPlaceholder()"
              [(ngModel)]="search"
              (ngModelChange)="filter($event)"
            />
          </p-iconfield>
        }
      </div>
    </ng-template>

    <p-table
      #table
      [value]="rows()"
      [loading]="loading()"
      [rowHover]="true"
      dataKey="id"
      [expandedRowKeys]="displayedKeys()"
      (expandedRowKeysChange)="internalKeys.set($any($event))"
      sortMode="single"
      [scrollable]="scrollable()"
      [scrollHeight]="scrollable() ? 'flex' : undefined"
      [paginator]="paginated() && rows().length > pageSize()"
      [rows]="pageSize()"
      [globalFilterFields]="searchFields()"
      [styleClass]="tableStyleClass()"
    >
      @if (!hosted) {
        <ng-template #caption>
          <ng-container [ngTemplateOutlet]="toolbar" />
        </ng-template>
      }

      <ng-template #header>
        <tr>
          @if (expandable()) {
            <th style="width: 3rem"></th>
          }
          @for (column of columns(); track column.field) {
            @if (column.noSort) {
              <th [style.width]="column.width">{{ column.header }}</th>
            } @else {
              <th [pSortableColumn]="column.field" [style.width]="column.width">
                {{ column.header }}
                <p-sortIcon [field]="column.field" />
              </th>
            }
          }
          @if (actionsTemplate()) {
            <th class="actions-cell" [style.width]="actionsWidth()">
              <span class="visually-hidden">{{ actionsHeader() }}</span>
            </th>
          }
        </tr>
      </ng-template>

      <ng-template #body let-row let-expanded="expanded">
        <tr
          [pRowToggler]="row"
          [class.data-row--clickable]="clickable()"
          [class.data-row--active]="row.id === activeId()"
          (click)="clickable() && rowSelect.emit(row)"
        >
          @if (expandable()) {
            <td>
              <p-button
                type="button"
                [text]="true"
                size="small"
                severity="secondary"
                [icon]="expanded ? 'pi pi-chevron-down' : 'pi pi-chevron-right'"
                ariaLabel="Toggle actions"
              />
            </td>
          }
          @for (column of columns(); track column.field) {
            <td [class.mono]="column.mono">
              @if (cellTemplate()) {
                <ng-container
                  [ngTemplateOutlet]="cellTemplate()!"
                  [ngTemplateOutletContext]="{$implicit: row, column: column}"
                />
              } @else {
                {{ display(row, column) }}
              }
            </td>
          }
          @if (actionsTemplate(); as actions) {
            <!-- The row's own click selects and expands it: not when it comes from an action. -->
            <td class="actions-cell" (click)="$event.stopPropagation()">
              <ng-container [ngTemplateOutlet]="actions" [ngTemplateOutletContext]="{$implicit: row}" />
            </td>
          }
        </tr>
      </ng-template>

      @if (expandable()) {
        <ng-template #expandedrow let-row>
          <tr class="detail-row">
            <td [attr.colspan]="columnCount()">
              <ng-container
                [ngTemplateOutlet]="expansionTemplate()!"
                [ngTemplateOutletContext]="{$implicit: row}"
              />
            </td>
          </tr>
        </ng-template>
      }

      <ng-template #emptymessage>
        <tr>
          <td [attr.colspan]="columnCount()" class="empty">
            {{ loading() ? loadingMessage() : searching() ? noMatchMessage() : emptyMessage() }}
          </td>
        </tr>
      </ng-template>

      <ng-template #loadingbody>
        <tr>
          <td [attr.colspan]="columnCount()" class="empty">
            {{ loadingMessage() }}
          </td>
        </tr>
      </ng-template>
    </p-table>
  `,
  styleUrl: './data-table.component.scss',
})
export class DataTableComponent<T extends DataRow = DataRow> {
  readonly rows = input.required<T[]>();
  readonly columns = input.required<readonly DataColumn[]>();
  readonly loading = input(false);

  /** Fields the search box matches; no search box when empty. */
  readonly searchFields = input<string[]>([]);
  readonly searchPlaceholder = input('Search');

  readonly paginated = input(true);
  readonly pageSize = input(10);
  /** Fills its container and scrolls, for a table inside a dashboard panel. */
  readonly scrollable = input(false);
  readonly tableStyleClass = input('p-datatable-sm');

  /** Highlights the row matching this id. */
  readonly activeId = input(-1);
  readonly clickable = input(true);

  readonly rowSelect = output<T>();

  readonly cellTemplate = contentChild<TemplateRef<unknown>>('cell');
  readonly expansionTemplate = contentChild<TemplateRef<unknown>>('expansion');
  readonly actionsTemplate = contentChild<TemplateRef<unknown>>('actions');
  /** Accessible name of the actions column, whose header shows nothing. */
  readonly actionsHeader = input('Actions');
  readonly actionsWidth = input('4rem');

  readonly emptyMessage = input('Nothing to show yet.');
  /** Shown instead of emptyMessage when the search box hides every row. */
  readonly noMatchMessage = input('No match for this search.');
  readonly loadingMessage = input('Loading…');

  search = '';
  /** Whether the search box holds text, so an empty table means no match rather than no rows. */
  protected readonly searching = signal(false);

  private readonly toolbarHost = inject(DataTableToolbarHost, {optional: true});
  private readonly destroyRef = inject(DestroyRef);
  /** A host shows the toolbar; the table then has no caption. */
  protected readonly hosted = this.toolbarHost !== null;
  private readonly toolbarTemplate = viewChild.required<TemplateRef<unknown>>('toolbar');
  private readonly primeTable = viewChild.required<Table>('table');

  /** Filters on the search fields; the box may sit outside the table, in a host. */
  protected filter(text: string): void {
    this.searching.set(!!text?.trim());
    this.primeTable().filterGlobal(text, 'contains');
  }

  constructor() {
    const host = this.toolbarHost;
    if (!host) return;
    afterNextRender(() => {
      const view = this.toolbarTemplate().createEmbeddedView({});
      // PrimeNG's p-button sets autofocus="true" on every button, and the
      // projected buttons already carry it. A browser focuses an element that
      // arrives on the page with autofocus, so inserted as is, the first header
      // button had focus on every page load. Dropped while the view is detached.
      for (const node of view.rootNodes) {
        if (node instanceof Element) {
          node.querySelectorAll('[autofocus]').forEach((element) => element.removeAttribute('autofocus'));
        }
      }
      host.toolbarContainer().insert(view);
      view.detectChanges();
      // The host may have gone first, taking the view with it.
      this.destroyRef.onDestroy(() => view.destroyed || view.destroy());
    });  }

  expandable(): boolean {
    return this.expansionTemplate() !== undefined;
  }

  /** Every column shown: the declared ones, the toggle column and the actions column. */
  protected readonly columnCount = computed(
    () => this.columns().length + (this.expandable() ? 1 : 0) + (this.actionsTemplate() ? 1 : 0),
  );

  readonly internalKeys = signal<Record<string, boolean>>({});

  /** pRowToggler's own expansion state, plus the active row when rows expand. */
  readonly displayedKeys = computed<Record<string, boolean>>(() => {
    const merged = {...this.internalKeys()};
    if (this.expandable() && this.activeId() !== -1) {
      merged[this.activeId()] = true;
    }
    return merged;
  });

  /** Default cell rendering: the row's value, or an em dash when absent. */
  display(row: T, column: DataColumn): string {
    const value = row[column.field];
    return value === null || value === undefined || value === '' ? '—' : String(value);
  }
}
