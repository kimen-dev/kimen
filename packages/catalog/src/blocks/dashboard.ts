import * as z from 'zod/mini';

import {
  type BlockMetadata,
  control,
  defineBlock,
  node,
  rootId,
  shell,
  text,
} from './definition.js';
import { chartFields, chartSlot, dashboardMetric, plot, trendingStat } from './measurements.js';
import { header, intent, part, unknownSource } from './page-parts.js';
import { column, projectRecords, records } from './records.js';

// The table reserves id for row identity. Authored column keys start with a letter.
const tableKey = (key: string) => (key === 'id' ? '_id' : key);
const periodKey = z.string().check(z.regex(/^[a-z0-9][a-z0-9_-]{0,31}$/u));

const tableColumn = z.strictObject({
  ...column.shape,
  type: z.optional(z.enum(['text', 'number', 'status'])),
  numeric: z.optional(z.boolean()),
  sortable: z.optional(z.boolean()),
  unit: z.optional(text),
});

const tone = z.enum(['neutral', 'info', 'success', 'warning', 'danger']);

const schema = z.strictObject({
  block: z.literal('dashboard'),
  id: rootId,
  title: text,
  scope: text,
  period: periodKey,
  periods: z.strictObject({
    ...intent.shape,
    options: z
      .array(z.strictObject({ key: periodKey, label: text }))
      .check(z.minLength(2), z.maxLength(4)),
  }),
  export: z.optional(intent),
  kpis: z.array(dashboardMetric).check(z.minLength(1), z.maxLength(4)),
  chart: chartSlot,
  ranking: z.strictObject(chartFields),
  table: z.strictObject({
    title: text,
    data: records(5),
    columns: z.array(tableColumn).check(z.minLength(1), z.maxLength(6)),
    tones: z.optional(z.record(text, tone)),
    pageSize: z.optional(z.union([z.literal(4), z.literal(5)])),
  }),
});

export const dashboardInfo = {
  description: 'Headline metrics with sparklines, a chart, a ranking and recent records.',
  whenToUse: 'Show how an app or workspace is doing.',
  whenNotToUse: 'Use report for a cited analysis or list-detail to work through records.',
  rules:
    'Give each metric one value or source. Named sources require a host lookup. Show different measures in the headline chart and ranking. Use rows in column order for recent records; optional column type, numeric, sortable, unit, tones and pageSize control presentation.',
  tags: [
    'main',
    'section',
    'div',
    'ki-page-header',
    'ki-segmented-control',
    'ki-segment',
    'ki-button',
    'ki-icon',
    'ki-stat',
    'ki-sparkline',
    'ki-chart',
    'ki-data-table',
  ],
  icons: ['download'],
  example: {
    version: 1,
    actions: ['period'],
    root: {
      block: 'dashboard',
      id: 'overview',
      title: 'Overview',
      scope: 'All agents',
      period: '7d',
      periods: {
        label: 'Period',
        action: 'period',
        options: [
          { key: '7d', label: '7 days' },
          { key: '30d', label: '30 days' },
        ],
      },
      kpis: [
        {
          key: 'runs',
          label: 'Runs',
          value: 21,
          trend: { label: 'Daily runs', description: 'Runs rose.', values: [9, 12] },
        },
      ],
      chart: {
        type: 'bar',
        title: 'Runs by day',
        description: 'Monday led.',
        data: { rows: [{ label: 'Mon', value: 12 }] },
      },
      ranking: {
        title: 'Top tools',
        description: 'Search led.',
        data: { rows: [{ label: 'Search', value: 8 }] },
      },
      table: {
        title: 'Recent runs',
        columns: [{ key: 'name', label: 'Run' }],
        data: { rows: [{ id: 'r1', cells: ['Search'] }] },
      },
    },
  },
} satisfies BlockMetadata<typeof schema>;

export const dashboardBlock = /* @__PURE__ */ defineBlock(schema, (data, context) => {
  const periods = new Set(data.periods.options.map((option) => option.key));
  if (periods.size !== data.periods.options.length || !periods.has(data.period)) {
    return 'Give distinct periods and select one of them';
  }
  if (new Set(data.kpis.map((item) => item.key)).size !== data.kpis.length) {
    return 'Metric keys must be distinct';
  }
  const metrics = [];
  for (const [index, item] of data.kpis.entries()) {
    const stat = trendingStat(context, item, index === 0);
    if (typeof stat === 'string') return stat;
    metrics.push(stat);
  }
  const chart = plot(context, 'chart', data.chart, true);
  if (typeof chart === 'string') return chart;
  const ranking = plot(context, 'ranking', { ...data.ranking, type: 'bar-list' }, true);
  if (typeof ranking === 'string') return ranking;
  const rows = projectRecords(
    context,
    data.table.data,
    data.table.columns.map((item) => item.key),
    5,
  );
  if (rows === undefined) {
    return 'source' in data.table.data
      ? unknownSource(data.table.data.source)
      : 'Table rows must match the columns and have distinct ids';
  }
  const periodsControl = part(context, 'period', {
    ...node(
      'ki-segmented-control',
      data.periods.options.map((option) =>
        part(
          context,
          `period-${option.key}`,
          node('ki-segment', [option.label], { value: option.key }),
        ),
      ),
      { label: data.periods.label, value: data.period, size: 'sm', 'full-width': true },
    ),
    action: data.periods.action,
  });
  return shell(context, data.title, 'dashboard', [
    header(context, data.title, data.scope, {
      actions: [
        periodsControl,
        ...(data.export === undefined
          ? []
          : [
              part(context, 'export', {
                ...control(data.export.label, data.export.action, 'outline'),
                slots: {
                  '': [data.export.label],
                  start: [node('ki-icon', [], { name: 'download', size: 'sm' })],
                },
              }),
            ]),
      ],
    }),
    node('div', metrics, { 'data-ki-block-layout': 'metrics' }),
    node('div', [chart, ranking], { 'data-ki-block-layout': 'plots' }),
    part(
      context,
      'table',
      node('ki-data-table', [], {
        caption: data.table.title,
        columns: JSON.stringify(
          data.table.columns.map(({ key, label, type, numeric, sortable, unit }) => ({
            key: tableKey(key),
            label,
            type: type ?? (numeric ? 'number' : 'text'),
            ...(numeric !== undefined && { numeric }),
            ...(sortable !== undefined && { sortable }),
            ...(unit !== undefined && { unit }),
          })),
        ),
        rows: JSON.stringify(
          rows.map(({ id, cells }) => ({
            ...Object.fromEntries([...cells].map(([key, value]) => [tableKey(key), value])),
            id,
          })),
        ),
        density: 'compact',
        'page-size': data.table.pageSize ?? 5,
        ...(data.table.tones !== undefined && { tones: JSON.stringify(data.table.tones) }),
      }),
    ),
  ]);
});
