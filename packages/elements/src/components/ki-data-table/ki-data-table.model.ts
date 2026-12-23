import { parseFormatDate } from '../../utils/format-date';
import { foldSearchText } from '../../utils/search-text';
import type { KiTableSortDetail } from '../ki-table/ki-table';

type KiDataTableColumnType = 'text' | 'number' | 'date' | 'status' | 'person' | 'trend';
export type KiDataTableTone = 'neutral' | 'info' | 'success' | 'warning' | 'danger';
type KiDataTableDateStyle = 'full' | 'long' | 'medium' | 'short';

interface KiDataTableFormat {
  style?: 'decimal' | 'percent' | 'currency' | 'unit';
  notation?: 'standard' | 'compact';
  currency?: string;
  unit?: string;
  minimumFractionDigits?: number;
  maximumFractionDigits?: number;
  dateStyle?: KiDataTableDateStyle;
  timeStyle?: KiDataTableDateStyle;
  timeZone?: string;
}

export interface KiDataTableColumn {
  key: string;
  label: string;
  sortable?: boolean;
  numeric?: boolean;
  type?: KiDataTableColumnType;
  meta?: boolean;
  format?: KiDataTableFormat;
  unit?: string;
}

export type KiDataTableCellValue = string | number | boolean | null | readonly number[];

export interface KiDataTableRow {
  /**
   * Unique and stable. A number is read as its decimal text, which is the key
   * that selection and events report.
   */
  id: string | number;
  [key: string]: KiDataTableCellValue | undefined;
}

export interface KiDataTableFilter {
  key: string;
  label: string;
  options: readonly string[];
}

export interface KiDataTableQuery {
  q: string;
  filters: string[];
  sort: KiTableSortDetail | null;
  page: number;
}

export interface KiDataTableRowAction {
  action: string;
  key: string;
}

export interface KiDataTableBulkAction {
  action: string;
  keys: string[];
}

export interface KiDataTableRowActivation {
  key: string;
}

export function readJson<T>(
  value: T | string | undefined,
  matches: (data: unknown) => data is T,
): T | undefined {
  if (typeof value !== 'string') return value;
  try {
    const data: unknown = JSON.parse(value);
    return matches(data) ? data : undefined;
  } catch {
    return undefined;
  }
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function uniqueBy<T>(values: readonly T[], keyOf: (item: T) => string): T[] {
  const keys = new Set<string>();
  return values.filter((item) => {
    const key = keyOf(item);
    if (!key.trim() || keys.has(key)) return false;
    keys.add(key);
    return true;
  });
}

/** The key of a row: its id as text, empty when it has none. */
export function rowKey(row: KiDataTableRow): string {
  const id: unknown = row.id;
  return typeof id === 'string' || Number.isFinite(id) ? String(id) : '';
}

export function textValue(value: unknown): string {
  return typeof value === 'string' || typeof value === 'boolean' || typeof value === 'number'
    ? String(value)
    : Array.isArray(value)
      ? value.filter((item: unknown) => typeof item === 'number').join(', ')
      : '';
}

export function rowValue(row: KiDataTableRow, key: string): KiDataTableCellValue | undefined {
  return Object.hasOwn(row, key) ? row[key] : undefined;
}

/**
 * How a column writes its dates and numbers in a locale. Other values give
 * undefined; options that Intl rejects give null.
 */
export function cellFormat(
  column: KiDataTableColumn,
  locale?: string,
): (value: KiDataTableCellValue | undefined) => string | null | undefined {
  const options = column.format ?? {};
  let numbers: Intl.NumberFormat | undefined;
  const dates = new Map<boolean, Intl.DateTimeFormat>();
  return (value) => {
    try {
      const date =
        column.type === 'date' && typeof value === 'string' ? parseFormatDate(value) : undefined;
      if (date) {
        const { dateStyle, timeStyle, timeZone } = options;
        let format = dates.get(date.calendarDate);
        if (!format) {
          format = new Intl.DateTimeFormat(locale, {
            dateStyle: dateStyle ?? (timeStyle ? undefined : 'medium'),
            timeStyle,
            timeZone: date.calendarDate ? 'UTC' : timeZone,
          });
          dates.set(date.calendarDate, format);
        }
        return format.format(date.date);
      }
      if (
        (column.numeric || column.type === 'number') &&
        typeof value === 'number' &&
        Number.isFinite(value)
      ) {
        const { style, currency, unit, notation } = options;
        const { minimumFractionDigits, maximumFractionDigits } = options;
        numbers ??= new Intl.NumberFormat(locale, {
          style: style ?? (currency === undefined ? 'decimal' : 'currency'),
          currency,
          unit,
          notation,
          minimumFractionDigits,
          maximumFractionDigits,
        });
        return numbers.format(value) + (column.unit ? `\u2009${column.unit}` : '');
      }
    } catch {
      return null;
    }
    return undefined;
  };
}

// Formats separate with several kinds of space; a reader types a plain one.
function searchText(text: string, locale: string | undefined): string {
  return foldSearchText(text.toLocaleLowerCase(locale)).replace(/\s+/gu, ' ');
}

/** Whether a row holds the text, as stored or as a column displays it. */
function rowSearch(
  columns: readonly KiDataTableColumn[],
  query: string,
  locale: string | undefined,
): (row: KiDataTableRow) => boolean {
  const search = searchText(query.trim(), locale);
  const shown = columns.map((column) => ({ key: column.key, format: cellFormat(column, locale) }));
  return (row) =>
    !search ||
    shown.some(({ key, format }) => {
      const value = rowValue(row, key);
      const stored = textValue(value);
      const displayed = Array.isArray(value) ? trendText(value, locale) : (format(value) ?? stored);
      return [stored, displayed].some((text) => searchText(text, locale).includes(search));
    });
}

/** The localized values of a trend, as its text alternative lists them. */
export function trendText(values: readonly unknown[], locale?: string): string {
  const number = new Intl.NumberFormat(locale);
  return values
    .filter((item): item is number => typeof item === 'number' && Number.isFinite(item))
    .map((item) => number.format(item))
    .join(', ');
}

function sortValue(row: KiDataTableRow, column: KiDataTableColumn): number | string | undefined {
  const value = rowValue(row, column.key);
  if (value === undefined || value === null) return undefined;
  if (column.type === 'date') {
    return parseFormatDate(typeof value === 'string' ? value : undefined)?.date.getTime();
  }
  if (column.numeric || column.type === 'number') {
    return typeof value === 'number' && Number.isFinite(value) ? value : undefined;
  }
  return textValue(value);
}

interface TablePage {
  rows: KiDataTableRow[];
  page: number;
  pages: number;
  from: number;
  to: number;
  total: number;
}

export function tablePage(
  rows: readonly KiDataTableRow[],
  columns: readonly KiDataTableColumn[],
  filter: KiDataTableFilter | undefined,
  query: KiDataTableQuery,
  pageSize: number,
  serverTotal?: number,
  locale?: string,
): TablePage {
  let records = uniqueBy(rows, rowKey);
  if (serverTotal === undefined) {
    const matches = rowSearch(columns, query.q, locale);
    const filters = new Set(query.filters);
    if (query.q.trim() || (filter && filters.size)) {
      records = records.filter(
        (row) =>
          (!filter || !filters.size || filters.has(textValue(rowValue(row, filter.key)))) &&
          matches(row),
      );
    }
    const sort = query.sort;
    const column = columns.find((item) => item.sortable && item.key === sort?.key);
    if (sort && column) {
      const collator = new Intl.Collator(locale, { numeric: true, sensitivity: 'base' });
      const direction = sort.direction === 'ascending' ? 1 : -1;
      records = records
        .map((row) => ({ row, value: sortValue(row, column) }))
        .sort(({ value: left }, { value: right }) => {
          if (left === undefined) return right === undefined ? 0 : 1;
          if (right === undefined) return -1;
          return (
            direction *
            (typeof left === 'number' && typeof right === 'number'
              ? left - right
              : collator.compare(String(left), String(right)))
          );
        })
        .map(({ row }) => row);
    }
  }

  const size = Number.isFinite(pageSize) ? Math.min(100, Math.max(1, Math.trunc(pageSize))) : 5;
  const total =
    serverTotal === undefined
      ? records.length
      : Number.isFinite(serverTotal)
        ? Math.max(0, Math.trunc(serverTotal))
        : 0;
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.max(1, Math.min(query.page, pages));
  const offset = (page - 1) * size;
  const start = serverTotal === undefined ? offset : 0;
  const visible = records.slice(start, start + size);
  return {
    rows: visible,
    page,
    pages,
    from: visible.length ? offset + 1 : 0,
    to: visible.length ? offset + visible.length : 0,
    total,
  };
}

interface GridPoint {
  row: number;
  column: number;
}

export function gridDestination(
  key: string,
  current: GridPoint,
  rowCount: number,
  columnCount: number,
  rtl: boolean,
  control: boolean,
  pageStep: number,
): GridPoint | undefined {
  let { row, column } = current;
  switch (key) {
    case 'ArrowLeft':
      column += rtl ? 1 : -1;
      break;
    case 'ArrowRight':
      column += rtl ? -1 : 1;
      break;
    case 'ArrowUp':
      row--;
      break;
    case 'ArrowDown':
      row++;
      break;
    case 'PageUp':
      row -= pageStep;
      break;
    case 'PageDown':
      row += pageStep;
      break;
    case 'Home':
      column = 0;
      if (control) row = 0;
      break;
    case 'End':
      column = columnCount - 1;
      if (control) row = rowCount - 1;
      break;
    default:
      return undefined;
  }
  return {
    row: Math.min(rowCount - 1, Math.max(0, row)),
    column: Math.min(columnCount - 1, Math.max(0, column)),
  };
}

export function trendPoints(values: readonly number[]): string {
  let min = Infinity;
  let max = -Infinity;
  for (const value of values) {
    min = Math.min(min, value);
    max = Math.max(max, value);
  }
  const span = max - min;
  return values
    .map((value, index) => {
      const x = values.length === 1 ? 36 : 1 + (70 * index) / (values.length - 1);
      const y = span ? 21 - (20 * (value - min)) / span : 11;
      return `${String(x)},${String(y)}`;
    })
    .join(' ');
}
