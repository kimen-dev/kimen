import { aggregate, type Datum } from './chart-data';
import { chartValue, positionValue } from './chart-format';
import type { PlotContext, PlotTarget } from './chart-layout';
import { extent, linear, nextIndex, type Point } from './chart-math';
import { svg, type SvgChild } from './chart-svg';
import type {
  ChartChannel,
  ChartDatum,
  ChartField,
  ChartStatus,
  ChartStatuses,
  ChartValue,
} from './chart-types';

interface GridStatus extends ChartStatus {
  key: string;
  mark: string;
}

interface GridCell {
  column: ChartValue;
  row: ChartValue;
  datum?: Datum;
  status?: GridStatus;
}

export interface GridData {
  columns: ChartValue[];
  rows: ChartValue[];
  cells: GridCell[];
  summaries: Map<ChartValue, string>;
  tooDense: boolean;
}

const GRID_CELL_LIMIT = 4096;
const CELL_HEIGHT = 28;
const ROW_LABEL_HEIGHT = 24;
const ROW_GAP = 2;
const EMPTY_MARK = '/';
const AXIS_HEIGHT = 24;
const EMPTY = 'var(--ki-surface-s2)';

export function prepareGrid(
  data: readonly ChartDatum[],
  x: ChartChannel,
  y: ChartChannel,
  color: ChartField,
  statuses?: ChartStatuses,
  summary?: ChartField,
): GridData {
  const columns = new Set<ChartValue>();
  const matrix = new Map<ChartValue, Map<ChartValue, ChartDatum[]>>();
  const summaries = new Map<ChartValue, string>();
  const statusByKey = new Map(
    Object.entries(statuses ?? {}).map(([key, status], index) => [
      key,
      { ...status, key, mark: String(index + 1) },
    ]),
  );
  const read = (row: ChartDatum, field: string) =>
    Object.hasOwn(row, field) ? row[field] : undefined;
  for (const datum of data) {
    const column = chartValue(read(datum, x.field), x);
    const row = chartValue(read(datum, y.field), y);
    if (column === undefined || row === undefined) continue;
    columns.add(column);
    let entries = matrix.get(row);
    if (!entries) {
      entries = new Map();
      matrix.set(row, entries);
    }
    const records = entries.get(column) ?? [];
    records.push(datum);
    entries.set(column, records);
    const note = summary && read(datum, summary.field);
    if (typeof note === 'string' && note.trim() && !summaries.has(row)) summaries.set(row, note);
  }
  const ordered = [...columns];
  if (x.type === 'temporal') ordered.sort((a, b) => positionValue(a) - positionValue(b));
  const indices = new Map(ordered.map((column, index) => [column, index]));
  const tooDense = matrix.size * ordered.length > GRID_CELL_LIMIT;
  const cells: GridCell[] = [];
  for (const [row, entries] of matrix) {
    const rowColumns = tooDense
      ? [...entries.keys()].sort((a, b) => (indices.get(a) ?? 0) - (indices.get(b) ?? 0))
      : ordered;
    for (const column of rowColumns) {
      const records = entries.get(column) ?? [];
      const cell: GridCell = { row, column };
      const last = records.at(-1);
      if (last && statuses) {
        const key = read(last, color.field);
        const status = typeof key === 'string' ? statusByKey.get(key) : undefined;
        if (
          typeof status?.label === 'string' &&
          status.label.trim() &&
          ['success', 'warning', 'danger', 'none'].includes(status.tone)
        ) {
          cell.status = status;
          cell.datum = {
            row: last,
            category: column,
            value: indices.get(column) ?? 0,
            series: { key: status.key, label: status.label, slot: 0 },
          };
        }
      } else if (last && 'type' in color && color.type === 'quantitative') {
        const measure = color as ChartChannel & { type: 'quantitative' };
        const values = records.flatMap((record) => {
          const value = chartValue(read(record, color.field), measure);
          return typeof value === 'number' ? [value] : [];
        });
        const operation = measure.aggregate ?? 'sum';
        const value = operation === 'count' ? records.length : aggregate(values, operation);
        if (value !== undefined) {
          cell.datum = {
            row:
              records.length > 1 || measure.aggregate
                ? { [x.field]: column, [y.field]: row, [color.field]: value }
                : last,
            category: column,
            value,
            series: { key: row, label: String(row), slot: 0 },
          };
        }
      }
      cells.push(cell);
    }
  }
  return { columns: ordered, rows: [...matrix.keys()], cells, summaries, tooDense };
}

export function sequentialStep(value: number | undefined, domain: Point): number {
  if (value === undefined) return 0;
  if (domain[0] === domain[1]) return 3;
  return Math.max(1, Math.min(6, 1 + Math.floor(linear(domain, [0, 6])(value))));
}

export function gridIndex(
  key: string,
  index: number,
  length: number,
  columns: number,
  rtl: boolean,
): number | undefined {
  if (!key.startsWith('Arrow') || index < 0 || !columns) return nextIndex(key, index, length, rtl);
  if (key === 'ArrowDown') return index + columns < length ? index + columns : index;
  if (key === 'ArrowUp') return index >= columns ? index - columns : index;
  const forward = key === (rtl ? 'ArrowLeft' : 'ArrowRight');
  const column = index % columns;
  return forward ? (column + 1 < columns ? index + 1 : index) : column ? index - 1 : index;
}

const cellHeight = (minTargetSize: number) => Math.max(CELL_HEIGHT, minTargetSize);
const rowHeight = (tracker: boolean, minTargetSize: number) =>
  cellHeight(minTargetSize) + (tracker ? ROW_LABEL_HEIGHT + ROW_GAP : 0);

export function gridHeight(grid: GridData, tracker: boolean, minTargetSize = 24): number {
  return grid.rows.length * rowHeight(tracker, minTargetSize) + AXIS_HEIGHT;
}

interface GridLegendEntry {
  color: string;
  label: string;
  tone?: ChartStatus['tone'];
  mark: string;
}

export function gridLegend(
  grid: GridData,
  tracker: boolean,
  noData: string,
  numberText: (value: number) => string,
  low?: string,
  high?: string,
): GridLegendEntry[] {
  const domain = extent(grid.cells.flatMap(({ datum }) => (datum ? [datum.value] : [])));
  const missing = grid.cells.some(({ datum }) => !datum);
  const empty = { color: EMPTY, label: noData, mark: EMPTY_MARK };
  if (tracker) {
    const statuses = new Map(
      grid.cells.flatMap(({ status }) => (status ? [[status.key, status]] : [])),
    );
    return [
      ...[...statuses.values()].map(({ label, tone, mark }) => ({
        label,
        color: trackerInk(tone),
        tone,
        mark,
      })),
      ...(missing ? [empty] : []),
    ];
  }
  return [
    ...(grid.cells.some(({ datum }) => datum)
      ? Array.from({ length: 6 }, (_, index) => ({
          color: sequenceInk(index + 1),
          mark: String(index + 1),
          label:
            index === 0
              ? low?.trim().length
                ? low
                : numberText(domain[0])
              : index === 5
                ? high?.trim().length
                  ? high
                  : numberText(domain[1])
                : '',
        }))
      : []),
    ...(missing ? [empty] : []),
  ];
}

function sequenceInk(step: number) {
  return step ? `var(--ki-chart-seq-${String(step)})` : EMPTY;
}

function trackerInk(tone: ChartStatus['tone'] | undefined) {
  return !tone || tone === 'none' ? EMPTY : `var(--ki-text-${tone}-high-em)`;
}

export function gridText(
  cell: GridCell,
  tracker: boolean,
  noData: string,
  format: (value: number) => string,
): string {
  return tracker ? (cell.status?.label ?? noData) : cell.datum ? format(cell.datum.value) : noData;
}

export function drawGrid(
  context: PlotContext,
  grid: GridData,
  active: number,
  tracker: boolean,
  noData: string,
  measureText: (value: number) => string,
  minTargetSize = 24,
): { width: number; marks: SvgChild; targets: PlotTarget[] } {
  const { columns, rows, cells, summaries } = grid;
  const { rtl, xText } = context;
  const rowText = (value: ChartValue) => context.yText(value);
  const left = tracker
    ? 0
    : Math.min(144, Math.max(52, ...rows.map((row) => rowText(row).length * 7 + 12)));
  const width = Math.max(context.width, left + columns.length * minTargetSize);
  const band = (width - left) / columns.length;
  const height = cellHeight(minTargetSize);
  const rowSize = rowHeight(tracker, minTargetSize);
  const plotX = (value: number) => (rtl ? width - value : value);
  const start = rtl ? 'end' : 'start';
  const end = rtl ? 'start' : 'end';
  const domain = extent(cells.flatMap(({ datum }) => (datum ? [datum.value] : [])));
  const targets: PlotTarget[] = [];
  const labels = rows.map((row, index) => {
    const text = rowText(row);
    const limit = Math.max(1, Math.floor((left - 12) / 7));
    return svg(
      'g',
      {},
      svg(
        'text',
        {
          x: plotX(tracker ? 0 : left - 8),
          y: index * rowSize + 17,
          class: 'tick',
          direction: 'ltr',
          'text-anchor': tracker ? start : end,
        },
        tracker || text.length <= limit ? text : `${text.slice(0, limit)}…`,
      ),
      tracker &&
        svg(
          'text',
          {
            x: plotX(width),
            y: index * rowSize + 17,
            class: 'direct',
            direction: 'ltr',
            'text-anchor': end,
          },
          summaries.get(row),
        ),
    );
  });
  const marks = cells.map((cell, index) => {
    const col = index % columns.length;
    const row = Math.floor(index / columns.length);
    const x = rtl ? width - left - (col + 1) * band : left + col * band;
    const y = row * rowSize + (tracker ? ROW_LABEL_HEIGHT : 0);
    const cx = x + band / 2;
    const cy = y + height / 2;
    const step = sequentialStep(cell.datum?.value, domain);
    const text = gridText(cell, tracker, noData, measureText);
    targets.push({
      point: [cx, cy],
      title: `${rowText(cell.row)} · ${xText(cell.column)}`,
      values: cell.datum ? [cell.datum] : [],
      text,
      rowSummary: summaries.get(cell.row),
      box: [x, y, band, height],
    });
    const mark = cell.status?.mark ?? String(step);
    return svg(
      'g',
      { class: cell.datum ? undefined : 'cell-empty' },
      svg('rect', {
        class: index === active ? 'cell point-active' : 'cell',
        x: x + 1,
        y: y + 1,
        width: band - 2,
        height: height - 2,
        rx: 3,
        fill: tracker ? trackerInk(cell.status?.tone) : sequenceInk(step),
      }),
      cell.datum
        ? svg(
            'text',
            {
              class: tracker ? 'cell-status' : 'cell-step',
              x: cx,
              y: cy,
              'text-anchor': 'middle',
              'dominant-baseline': 'central',
              direction: 'ltr',
              textLength: mark.length > 2 ? Math.min(band - 6, mark.length * 7) : undefined,
              lengthAdjust: mark.length > 2 ? 'spacingAndGlyphs' : undefined,
            },
            mark,
          )
        : svg('path', {
            class: 'cell-pattern',
            d: `M${String(cx - 4)} ${String(cy + 4)}l8 -8`,
          }),
    );
  });
  const stride = Math.max(
    1,
    Math.ceil(Math.max(...columns.map((column) => xText(column).length * 7 + 8)) / band),
  );
  const ticks = columns.map((column, index) => {
    if (tracker ? index !== 0 && index !== columns.length - 1 : index % stride !== 0) return null;
    const first = index === 0;
    return svg(
      'text',
      {
        x: plotX(tracker ? (first ? 0 : width) : left + (index + 0.5) * band),
        y: rows.length * rowSize + 16,
        class: 'tick',
        direction: 'ltr',
        'text-anchor': tracker ? (first ? start : end) : 'middle',
      },
      xText(column),
    );
  });
  return { width, marks: [labels, marks, ticks], targets };
}
