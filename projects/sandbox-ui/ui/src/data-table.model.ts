import {ViewContainerRef} from '@angular/core';

/** A column of a data table. `field` is a key on the flattened view row. */
export interface DataColumn {
  field: string;
  header: string;
  /** Rendered in a monospace cell (ids, codes, identifiers). */
  mono?: boolean;
  /** Column is not sortable; sortable by default. */
  noSort?: boolean;
  /** Fixed width, e.g. '8rem'. */
  width?: string;
}

/**
 * The minimum a row must expose. Tables flatten their entities into view
 * rows so sorting and filtering operate on the values actually displayed.
 */
export interface DataRow {
  id: number;

  [key: string]: unknown;
}

/**
 * Provided by a container (a dashboard card, say) that shows the toolbar of
 * the data tables inside it, typically in its header: the projected toolbar
 * content and the search box. A table finding one inserts its toolbar into
 * `toolbarContainer()` after its first render, removes it when destroyed, and
 * drops its own caption. There the toolbar grows into the room it is given
 * and its search box with it, up to `--sui-table-search-max-width` (32rem).
 */
export abstract class DataTableToolbarHost {
  /** Where the toolbars go, e.g. `<ng-container #toolbars />` in the header, read as a ViewContainerRef. */
  abstract toolbarContainer(): ViewContainerRef;
}
