import '../../../icons/ellipsis.js';
import '../../../icons/search.js';
import {
  Component,
  Element,
  Event,
  type EventEmitter,
  h,
  Listen,
  Prop,
  State,
  Watch,
} from '@stencil/core';
import { formatLocale } from '../../utils/format-locale';
import type { KiMenuSelectDetail } from '../ki-menu/ki-menu';
import type {
  KiTableDensity,
  KiTableSelectionDetail,
  KiTableSortDetail,
} from '../ki-table/ki-table';
import {
  gridDestination,
  isRecord,
  type KiDataTableBulkAction,
  type KiDataTableColumn,
  type KiDataTableFilter,
  type KiDataTableQuery,
  type KiDataTableRow,
  type KiDataTableRowAction,
  type KiDataTableRowActivation,
  type KiDataTableTone,
  readJson,
  rowValue,
  tablePage,
  textValue,
  trendPoints,
  uniqueBy,
} from './ki-data-table.model';

const initialQuery: KiDataTableQuery = { q: '', filters: [], sort: null, page: 1 };

const isStringList = (value: unknown): value is string[] =>
  Array.isArray(value) && value.every((item) => typeof item === 'string');

const hasKeyAndLabel = (value: unknown): value is { key: string; label: string } =>
  isRecord(value) && typeof value.key === 'string' && typeof value.label === 'string';

const readColumns = (value: string | readonly KiDataTableColumn[]) =>
  uniqueBy(
    readJson(
      value,
      (data): data is KiDataTableColumn[] => Array.isArray(data) && data.every(hasKeyAndLabel),
    ) ?? [],
    (column) => column.key,
  );

const readRows = (value: string | readonly KiDataTableRow[]) =>
  readJson(
    value,
    (data): data is KiDataTableRow[] =>
      Array.isArray(data) &&
      data.every((item: unknown) => isRecord(item) && typeof item.id === 'string'),
  ) ?? [];

function fill(template: string, values: Record<string, number | string>): string {
  return template.replace(/\{(\w+)\}/gu, (token, key: string) =>
    Object.hasOwn(values, key) ? String(values[key]) : token,
  );
}

interface ActiveCell {
  row: number;
  column: number;
  rowId: string | undefined;
  columnId: string | undefined;
}

/**
 * An interactive record grid with search, filtering, sorting, page navigation and selection.
 *
 * @whenToUse Let people find and act on records with shared fields, such as deployments or invoices.
 * Supply a caption, named columns and rows with stable IDs. Allow selection with selectable, or enable row activation with activatable.
 * @whenNotToUse Show authored markup, key-value details or page layout. Use ki-table for a native table without grid controls.
 * @slot toolbar - Application actions alongside the search and filters.
 * @part toolbar - Search, filter chips and application actions.
 * @part bulk - The region containing the selected count and bulk actions.
 * @part frame - The scrolling table frame. Set a maximum block size here for sticky headers.
 * @part footer - The range announcement and pagination controls.
 * @catalogAction ki-row-activate
 */
@Component({ tag: 'ki-data-table', styleUrl: 'ki-data-table.css', shadow: true })
export class KiDataTable {
  @Element() private host!: HTMLElement;

  /**
   * Accessible grid name and visible caption.
   * @catalogRequired
   */
  @Prop() caption = '';

  /**
   * Ordered columns as [{key,label,sortable?,numeric?,meta?,type?,unit?,format?}].
   * Type is text, number, date, status, person or trend. Format accepts style
   * (decimal, percent, currency, unit), notation (standard, compact), currency,
   * unit, fraction digits, dateStyle/timeStyle (full, long, medium, short) and timeZone.
   * @attributeType string
   * @catalogRequired
   */
  @Prop() columns: readonly KiDataTableColumn[] | string = [];

  /**
   * Records with a unique, stable string id. Cell values are text, a number, a boolean, null or a numeric trend array.
   * @attributeType string
   * @catalogRequired
   */
  @Prop() rows: readonly KiDataTableRow[] | string = [];

  /**
   * One filter group, {key,label,options}, where options is an array of strings.
   * @attributeType string
   */
  @Prop() filter?: KiDataTableFilter | string;

  /**
   * Action names offered when rows are selected. Pass an array of strings or its JSON text.
   * @attributeType string
   */
  @Prop() bulkActions: readonly string[] | string = [];

  /**
   * Action names in the menu on each row. Pass an array of strings or its JSON text.
   * @attributeType string
   */
  @Prop() rowActions: readonly string[] | string = [];

  /**
   * Maps status text to neutral, info, success, warning or danger badge tones.
   * @attributeType string
   */
  @Prop() tones?: Readonly<Record<string, KiDataTableTone>> | string;

  /**
   * Number of records on each page.
   * @minimum 1
   */
  @Prop() pageSize = 5;

  /**
   * Total matching records in server mode, across all pages.
   * @minimum 0
   */
  @Prop() total?: number;

  /** Report queries instead of filtering, sorting and paginating the supplied rows. */
  @Prop() server = false;

  /** Adds a checkbox column. The header checkbox manages the current page. */
  @Prop() selectable = false;

  /** Makes the row header an activation button and enables Enter on data cells. */
  @Prop() activatable = false;

  /** Uses the compact row height when set to compact. */
  @Prop() density: KiTableDensity = 'default';

  /** Keeps column headers visible inside a vertically constrained frame. */
  @Prop() stickyHeader = false;

  /** Keeps the grid busy and shows decorative placeholder rows. */
  @Prop() loading = false;

  /** Grid name when no visible caption is supplied. */
  @Prop() gridLabel = 'Data table';

  /** Accessible search field name. */
  @Prop() searchLabel = 'Search records';

  /** Placeholder displayed in the empty search field. */
  @Prop() searchPlaceholderLabel = 'Search';

  /** Name of the current-page selection checkbox. */
  @Prop() selectAllLabel = 'Select all rows on this page';

  /** Checkbox name with {row} replaced by the row name. */
  @Prop() rowSelectionLabel = 'Select {row}';

  /** Accessible label of the bulk actions region. */
  @Prop() bulkActionsLabel = 'Bulk actions';

  /** Polite count with {count} replaced by the number of selected records. */
  @Prop() selectionCountLabel = '{count} selected';

  /** Clears every selected record. */
  @Prop() clearSelectionLabel = 'Clear selection';

  /** Name of the trailing action column. */
  @Prop() actionsLabel = 'Actions';

  /** Row menu trigger name with {row} replaced by the row name. */
  @Prop() rowActionsLabel = 'Actions for {row}';

  /** Text alternative for a trend with {values} replaced by the localized values. */
  @Prop() trendLabel = 'Trend: {values}';

  /** Polite result range with {from}, {to} and {total} replaced by localized counts. */
  @Prop() resultCountLabel = 'Showing {from}–{to} of {total}';

  /** Polite status while records are loading. */
  @Prop() loadingLabel = 'Loading records';

  /** Empty view heading and status when the query returns no rows. */
  @Prop() emptyLabel = 'No matching rows';

  /** Supporting guidance when search or filters return no rows. */
  @Prop() emptyDescriptionLabel = 'Check the spelling or remove a filter.';

  /** Clears the active search and filter. */
  @Prop() clearFiltersLabel = 'Clear filters';

  /** Name of the pagination navigation landmark. */
  @Prop() paginationLabel = 'Table pages';

  /** Name of the previous-page button. */
  @Prop() previousPageLabel = 'Previous page';

  /** Name of the next-page button. */
  @Prop() nextPageLabel = 'Next page';

  /** Page button template containing {page}. */
  @Prop() pageLabel = 'Page {page}';

  /** Compact pagination template containing {page} and {pages}. */
  @Prop() compactPageLabel = 'Page {page} of {pages}';

  /** Server-mode request carrying the complete current search, filters, sort and page. */
  @Event({ eventName: 'ki-query-change', cancelable: false })
  queryChange!: EventEmitter<KiDataTableQuery>;

  /** Selected record keys after a user changes the selection. */
  @Event({ eventName: 'ki-selection-change', cancelable: false })
  selectionChange!: EventEmitter<KiTableSelectionDetail>;

  /** A bulk action name and the selected record keys. */
  @Event({ eventName: 'ki-bulk-action', cancelable: false })
  bulkAction!: EventEmitter<KiDataTableBulkAction>;

  /** A row menu action name and the record key. */
  @Event({ eventName: 'ki-row-action', cancelable: false })
  rowAction!: EventEmitter<KiDataTableRowAction>;

  /** The key of the activated record. Enable with activatable. */
  @Event({ eventName: 'ki-row-activate', cancelable: false })
  rowActivate!: EventEmitter<KiDataTableRowActivation>;

  @State() private query: KiDataTableQuery = initialQuery;
  @State() private selected: ReadonlySet<string> = new Set();

  private table: HTMLTableElement | undefined;
  private search: HTMLKiInputElement | undefined;
  private active?: ActiveCell;
  private restoreCell = false;
  private view = tablePage([], [], undefined, initialQuery, 5);

  @Watch('rows')
  @Watch('server')
  @Watch('selectable')
  protected reconcileSelection(): void {
    if (!this.selected.size || (this.selectable && this.server)) return;
    const available = new Set(this.selectable ? readRows(this.rows).map((row) => row.id) : []);
    const kept = [...this.selected].filter((key) => available.has(key));
    if (kept.length !== this.selected.size) this.selected = new Set(kept);
  }

  @Watch('columns')
  @Watch('filter')
  @Watch('pageSize')
  protected reconcileQuery(): void {
    const { sort, filters } = this.query;
    this.query = {
      ...this.query,
      sort: readColumns(this.columns).some((column) => column.sortable && column.key === sort?.key)
        ? sort
        : null,
      filters: filters.filter((value) => this.readFilter()?.options.includes(value)),
      page: 1,
    };
  }

  componentWillRender(): void {
    const focus = this.host.shadowRoot?.activeElement;
    this.restoreCell = !!focus && this.table?.contains(focus) === true;
  }

  componentDidRender(): void {
    if (!this.restoreCell) return;
    const focus = this.host.shadowRoot?.activeElement;
    if (focus && this.table?.contains(focus)) return;
    const active = this.table?.querySelector<HTMLTableCellElement>(
      'th[tabindex="0"],td[tabindex="0"]',
    );
    if (active) this.focusCell(active);
    else this.search?.shadowRoot?.querySelector('input')?.focus();
  }

  private readFilter(): KiDataTableFilter | undefined {
    return readJson(
      this.filter,
      (data): data is KiDataTableFilter =>
        hasKeyAndLabel(data) && 'options' in data && isStringList(data.options),
    );
  }

  private updateQuery(change: Partial<KiDataTableQuery>): void {
    const next = { ...this.query, page: 1, ...change };
    this.query = next;
    if (this.server)
      this.queryChange.emit({
        ...next,
        filters: [...next.filters],
        sort: next.sort && { ...next.sort },
      });
  }

  private changeSelection(keys: readonly string[], checked: boolean): void {
    const next = new Set(this.selected);
    for (const key of keys) {
      if (checked) next.add(key);
      else next.delete(key);
    }
    this.selected = next;
    this.selectionChange.emit({ keys: [...next] });
  }

  private selectPage(toggle: boolean): void {
    const keys = this.view.rows.map((row) => row.id);
    if (!keys.length) return;
    this.changeSelection(keys, !toggle || !keys.every((key) => this.selected.has(key)));
  }

  private clearSelection(): void {
    this.changeSelection([...this.selected], false);
    this.table?.querySelector<HTMLTableCellElement>('th[tabindex="0"],td[tabindex="0"]')?.focus();
  }

  private clearFilters(): void {
    this.updateQuery({ q: '', filters: [] });
    this.search?.shadowRoot?.querySelector('input')?.focus();
  }

  private focusCell(cell: HTMLTableCellElement): void {
    cell.focus({ preventScroll: true });
    cell.scrollIntoView({ block: 'nearest', inline: 'nearest' });
  }

  private eventCell(event: Event): HTMLTableCellElement | undefined {
    return event.composedPath().find((node) => node instanceof HTMLTableCellElement);
  }

  private onGridFocus(event: FocusEvent): void {
    const cell = this.eventCell(event);
    const row = cell?.parentElement;
    if (!cell || !(row instanceof HTMLTableRowElement)) return;
    for (const previous of this.table?.querySelectorAll<HTMLTableCellElement>(
      'th[tabindex="0"],td[tabindex="0"]',
    ) ?? []) {
      previous.tabIndex = -1;
    }
    cell.tabIndex = 0;
    this.active = {
      row: row.rowIndex,
      column: cell.cellIndex,
      rowId: row.dataset.rowId,
      columnId: cell.dataset.columnId,
    };
  }

  @Listen('keydown', { capture: true })
  protected onGridKey(event: KeyboardEvent): void {
    if (event.defaultPrevented || event.isComposing || event.altKey || !this.table) return;
    const path = event.composedPath();
    if (
      !path.includes(this.table) ||
      path.some((node) => node instanceof HTMLElement && node.localName === 'ki-menu')
    )
      return;
    const cell = this.eventCell(event);
    const row = cell?.parentElement;
    if (!cell || !(row instanceof HTMLTableRowElement)) return;
    const primary = event.ctrlKey || event.metaKey;
    const key = row.dataset.rowId;

    if (this.selectable && primary && event.key.toLowerCase() === 'a') {
      event.preventDefault();
      if (!event.repeat) this.selectPage(false);
      return;
    }
    if (this.selectable && key !== undefined && event.shiftKey && event.key === ' ') {
      event.preventDefault();
      if (!event.repeat) this.changeSelection([key], !this.selected.has(key));
      return;
    }

    const control = cell.querySelector<HTMLElement>(
      'button, ki-checkbox, ki-icon-button, ki-button',
    );
    const onCell = path[0] === cell;
    if (
      (onCell && (event.key === 'Enter' || event.key === ' ')) ||
      (event.key === 'F2' && control?.localName === 'ki-icon-button')
    ) {
      if (!control && !(event.key === 'Enter' && this.activatable && key !== undefined)) return;
      event.preventDefault();
      if (event.repeat) return;
      if (control) control.click();
      else if (key !== undefined) this.rowActivate.emit({ key });
      return;
    }
    if (primary && event.key !== 'Home' && event.key !== 'End') return;
    const frame = this.table.parentElement;
    const rowHeight = this.table.tBodies[0]?.rows[0]?.getBoundingClientRect().height ?? 0;
    const pageStep =
      rowHeight && frame
        ? Math.max(
            1,
            Math.floor((frame.clientHeight - (this.table.tHead?.offsetHeight ?? 0)) / rowHeight),
          )
        : 1;
    const point = gridDestination(
      event.key,
      { row: row.rowIndex, column: cell.cellIndex },
      this.view.rows.length + 1,
      row.cells.length,
      getComputedStyle(this.table).direction === 'rtl',
      primary,
      pageStep,
    );
    if (!point) return;
    event.preventDefault();
    const destination = this.table.rows[point.row]?.cells[point.column];
    if (destination && destination !== cell) this.focusCell(destination);
  }

  private cellProps(
    row: number,
    column: number,
    columnId: string,
    current: { row: number; column: number },
  ) {
    return {
      'data-column-id': columnId,
      tabIndex: row === current.row && column === current.column ? 0 : -1,
    };
  }

  private renderValue(
    column: KiDataTableColumn,
    row: KiDataTableRow,
    tones: Readonly<Record<string, KiDataTableTone>>,
  ) {
    const value = rowValue(row, column.key);
    const text = textValue(value);
    const options = column.format;
    if (column.type === 'date' && typeof value === 'string') {
      const { dateStyle, timeStyle, timeZone } = options ?? {};
      return (
        <ki-format-date
          date={value}
          {...(dateStyle === undefined ? {} : { dateStyle })}
          {...(timeStyle === undefined ? {} : { timeStyle })}
          {...(timeZone === undefined ? {} : { timeZone })}
        />
      );
    }
    if (column.type === 'status' && text) {
      const tone = Object.hasOwn(tones, text) ? tones[text] : undefined;
      return (
        <ki-badge size="sm" tone={tone ?? 'neutral'}>
          {text}
        </ki-badge>
      );
    }
    if (column.type === 'person' && text) {
      const initials = text
        .trim()
        .split(/\s+/u)
        .slice(0, 2)
        .map((word) => Array.from(word)[0])
        .join('');
      return (
        <span class="person">
          <ki-avatar size="xs" initials={initials} aria-hidden="true" />
          {text}
        </span>
      );
    }
    if (column.type === 'trend' && Array.isArray(value)) {
      const numbers = value.filter(
        (item: unknown): item is number => typeof item === 'number' && Number.isFinite(item),
      );
      if (!numbers.length) return null;
      const number = new Intl.NumberFormat(formatLocale(this.host));
      const values = numbers.map((item) => number.format(item)).join(', ');
      return (
        <svg
          class="trend"
          role="img"
          aria-label={fill(this.trendLabel, { values })}
          viewBox="0 0 72 22"
        >
          {numbers.length === 1 ? (
            <circle cx="36" cy="11" r="2" fill="currentColor" />
          ) : (
            <polyline
              points={trendPoints(numbers)}
              fill="none"
              stroke="currentColor"
              stroke-width="2"
            />
          )}
        </svg>
      );
    }
    if ((column.numeric || column.type === 'number') && typeof value === 'number') {
      const { style, currency, unit, notation, minimumFractionDigits, maximumFractionDigits } =
        options ?? {};
      return [
        <ki-format-number
          value={value}
          {...(style === undefined || style === 'currency' ? {} : { formatStyle: style })}
          {...(currency === undefined ? {} : { currency })}
          {...(unit === undefined ? {} : { unit })}
          {...(notation === 'compact' ? { notation } : {})}
          {...(minimumFractionDigits === undefined ? {} : { minimumFractionDigits })}
          {...(maximumFractionDigits === undefined ? {} : { maximumFractionDigits })}
        />,
        column.unit ? `\u2009${column.unit}` : null,
      ];
    }
    return text;
  }

  render() {
    const columns = readColumns(this.columns);
    const rows = readRows(this.rows);
    const filter = this.readFilter();
    const actions = uniqueBy(readJson(this.rowActions, isStringList) ?? [], (action) => action);
    const bulk = uniqueBy(readJson(this.bulkActions, isStringList) ?? [], (action) => action);
    const tones =
      readJson(this.tones, (data): data is Record<string, KiDataTableTone> => isRecord(data)) ?? {};
    const locale = formatLocale(this.host);
    this.view = tablePage(
      rows,
      columns,
      filter,
      this.query,
      this.pageSize,
      this.server ? (this.total ?? rows.length) : undefined,
      locale,
    );
    const view = this.view;
    const number = new Intl.NumberFormat(locale);
    const selected = this.selectable ? this.selected : new Set<string>();
    const selectedOnPage = view.rows.filter((row) => selected.has(row.id)).length;
    const checkedPage = selectedOnPage > 0 && selectedOnPage === view.rows.length;
    const offset = Number(this.selectable);
    const columnIds = [
      ...(this.selectable ? ['selection'] : []),
      ...columns.map((column) => `data:${column.key}`),
      ...(actions.length ? ['actions'] : []),
    ];
    const activeRow =
      this.active?.rowId === undefined
        ? 0
        : view.rows.findIndex((row) => row.id === this.active?.rowId) + 1;
    const activeColumn = columnIds.indexOf(this.active?.columnId ?? '');
    const current = {
      row: activeRow || Math.min(this.active?.row ?? 0, view.rows.length),
      column:
        activeColumn < 0 ? Math.min(this.active?.column ?? 0, columnIds.length - 1) : activeColumn,
    };
    const filtered = this.query.q !== '' || this.query.filters.length > 0;
    const showGrid = columns.length > 0 && (view.rows.length > 0 || this.loading);
    const status = this.loading
      ? this.loadingLabel
      : view.rows.length
        ? fill(this.resultCountLabel, {
            from: number.format(view.from),
            to: number.format(view.to),
            total: number.format(view.total),
          })
        : this.emptyLabel;

    const selectionCount = selected.size
      ? fill(this.selectionCountLabel, { count: number.format(selected.size) })
      : '';

    return [
      <div part="toolbar" class="toolbar">
        <ki-input
          ref={(input) => {
            this.search = input;
          }}
          type="search"
          size="sm"
          labelHidden
          label={this.searchLabel}
          placeholder={this.searchPlaceholderLabel}
          value={this.query.q}
          onInput={(event) => {
            this.updateQuery({ q: (event.currentTarget as HTMLKiInputElement).value });
          }}
        >
          <ki-icon slot="start" name="search" aria-hidden="true" />
        </ki-input>
        {filter && (
          <ki-chip-group type="filter" label={filter.label}>
            {uniqueBy(filter.options, (option) => option).map((option) => (
              <ki-chip
                key={option}
                size="sm"
                value={option}
                selected={this.query.filters.includes(option)}
                onKi-change={(event) => {
                  const rest = this.query.filters.filter((value) => value !== option);
                  this.updateQuery({ filters: event.detail.selected ? [...rest, option] : rest });
                }}
              >
                {option}
              </ki-chip>
            ))}
          </ki-chip-group>
        )}
        <span class="tools">
          <slot name="toolbar" />
        </span>
      </div>,
      <span class="sr" role="status">
        {selectionCount}
      </span>,
      <div
        role="region"
        aria-label={this.bulkActionsLabel}
        part="bulk"
        class="bulk"
        hidden={!selected.size}
      >
        <span class="bulk-count" aria-hidden="true">
          {selectionCount}
        </span>
        {bulk.map((action) => (
          <ki-button
            key={action}
            size="sm"
            type="button"
            variant="quaternary"
            onClick={() => {
              this.bulkAction.emit({ action, keys: [...selected] });
            }}
          >
            {action}
          </ki-button>
        ))}
        <ki-button
          size="sm"
          type="button"
          variant="quaternary"
          onClick={() => {
            this.clearSelection();
          }}
        >
          {this.clearSelectionLabel}
        </ki-button>
      </div>,
      showGrid ? (
        <ki-table
          part="frame"
          tabIndex={-1}
          density={this.density}
          stickyHeader={this.stickyHeader}
          onKi-sort={(event: CustomEvent<KiTableSortDetail>) => {
            event.stopPropagation();
            this.updateQuery({ sort: event.detail });
          }}
        >
          <table
            ref={(element) => {
              this.table = element;
            }}
            role="grid"
            aria-readonly="true"
            aria-label={this.caption.trim() ? undefined : this.gridLabel}
            aria-labelledby={this.caption.trim() ? 'caption' : undefined}
            aria-multiselectable={this.selectable ? 'true' : undefined}
            aria-rowcount={Math.max(view.total, view.to) + 1}
            aria-busy={this.loading ? 'true' : undefined}
            onFocusin={(event) => {
              this.onGridFocus(event);
            }}
          >
            {this.caption.trim() && <caption id="caption">{this.caption}</caption>}
            <thead>
              <tr aria-rowindex={1}>
                {this.selectable && (
                  <th
                    scope="col"
                    aria-label={this.selectAllLabel}
                    class="ki-table-selection"
                    {...this.cellProps(0, 0, 'selection', current)}
                  >
                    <ki-checkbox
                      size="sm"
                      tabIndex={-1}
                      aria-label={this.selectAllLabel}
                      disabled={!view.rows.length}
                      checked={checkedPage}
                      indeterminate={selectedOnPage > 0 && !checkedPage}
                      onChange={() => {
                        this.selectPage(true);
                      }}
                    />
                  </th>
                )}
                {columns.map((column, index) => {
                  const direction =
                    column.sortable && this.query.sort?.key === column.key
                      ? this.query.sort.direction
                      : undefined;
                  return (
                    <th
                      key={column.key}
                      scope="col"
                      aria-sort={direction}
                      data-sort={column.sortable ? column.key : undefined}
                      data-numeric={column.numeric || column.type === 'number' ? '' : undefined}
                      {...this.cellProps(0, index + offset, `data:${column.key}`, current)}
                    >
                      {column.sortable ? (
                        <button type="button" tabIndex={-1}>
                          {column.label}
                        </button>
                      ) : (
                        column.label
                      )}
                    </th>
                  );
                })}
                {actions.length > 0 && (
                  <th
                    scope="col"
                    aria-label={this.actionsLabel}
                    {...this.cellProps(0, columnIds.length - 1, 'actions', current)}
                  >
                    <span class="sr">{this.actionsLabel}</span>
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {view.rows.map((row, index) => {
                const rowNumber = index + 1;
                const name = textValue(rowValue(row, columns[0]?.key ?? '')).trim() || row.id;
                const actionId = `actions-${String(index)}`;
                return (
                  <tr
                    key={row.id}
                    data-row-id={row.id}
                    aria-rowindex={view.from + rowNumber}
                    aria-selected={this.selectable ? String(selected.has(row.id)) : undefined}
                  >
                    {this.selectable && (
                      <td
                        class="ki-table-selection"
                        {...this.cellProps(rowNumber, 0, 'selection', current)}
                      >
                        <ki-checkbox
                          size="sm"
                          tabIndex={-1}
                          aria-label={fill(this.rowSelectionLabel, { row: name })}
                          checked={selected.has(row.id)}
                          onChange={() => {
                            this.changeSelection([row.id], !this.selected.has(row.id));
                          }}
                        />
                      </td>
                    )}
                    {columns.map((column, columnIndex) => {
                      const Cell = columnIndex === 0 ? 'th' : 'td';
                      const value = this.renderValue(column, row, tones);
                      return (
                        <Cell
                          key={column.key}
                          {...(columnIndex === 0 ? { scope: 'row' } : {})}
                          data-numeric={column.numeric || column.type === 'number' ? '' : undefined}
                          data-meta={column.meta ? '' : undefined}
                          {...this.cellProps(
                            rowNumber,
                            columnIndex + offset,
                            `data:${column.key}`,
                            current,
                          )}
                        >
                          {columnIndex === 0 && this.activatable ? (
                            <ki-button
                              type="button"
                              size="sm"
                              variant="quaternary"
                              tabIndex={-1}
                              onClick={() => this.rowActivate.emit({ key: row.id })}
                            >
                              {value === '' ? name : value}
                            </ki-button>
                          ) : (
                            value
                          )}
                        </Cell>
                      );
                    })}
                    {actions.length > 0 && (
                      <td {...this.cellProps(rowNumber, columnIds.length - 1, 'actions', current)}>
                        <ki-icon-button
                          id={actionId}
                          variant="quaternary"
                          size="xs"
                          tabIndex={-1}
                          label={fill(this.rowActionsLabel, { row: name })}
                        >
                          <ki-icon name="ellipsis" aria-hidden="true" />
                        </ki-icon-button>
                        <ki-menu
                          anchor={actionId}
                          placement="bottom-end"
                          onKi-select={(event: CustomEvent<KiMenuSelectDetail>) => {
                            event.stopPropagation();
                            this.rowAction.emit({ action: event.detail.value, key: row.id });
                          }}
                        >
                          {actions.map((action) => (
                            <ki-menu-item key={action} value={action}>
                              {action}
                            </ki-menu-item>
                          ))}
                        </ki-menu>
                      </td>
                    )}
                  </tr>
                );
              })}
            </tbody>
            {this.loading && (
              <tbody aria-hidden="true">
                {Array.from({ length: view.rows.length ? 1 : 3 }, (_, index) => (
                  <tr key={index} class="ki-table-placeholder" aria-hidden="true">
                    {columnIds.map((id) => (
                      <td key={id}>
                        <span />
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            )}
          </table>
        </ki-table>
      ) : !this.loading ? (
        <ki-empty-state size="sm" heading={this.emptyLabel} iconName="search">
          {filtered ? this.emptyDescriptionLabel : null}
          {filtered && (
            <ki-button
              slot="actions"
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => {
                this.clearFilters();
              }}
            >
              {this.clearFiltersLabel}
            </ki-button>
          )}
        </ki-empty-state>
      ) : null,
      <div part="footer" class="footer">
        <span role="status" class={{ sr: !showGrid && !this.loading }}>
          {status}
        </span>
        {view.pages > 1 && (
          <ki-pagination
            page={view.page}
            pages={view.pages}
            label={this.paginationLabel}
            previousLabel={this.previousPageLabel}
            nextLabel={this.nextPageLabel}
            pageLabel={this.pageLabel}
            compactLabel={this.compactPageLabel}
            onKi-page-change={(event) => {
              event.preventDefault();
              event.stopPropagation();
              this.updateQuery({ page: event.detail.page });
            }}
          />
        )}
      </div>,
    ];
  }
}
