import * as z from 'zod/mini';

import type { UiSpecNode } from '../validate.js';
import { type BlockContext, key, node, text } from './definition.js';
import { cellAt, hostRows, part, reference, source, unknownSource } from './page-parts.js';

const metricFields = {
  key,
  label: text,
  unit: z.optional(text),
  delta: z.optional(z.number()),
  deltaLabel: z.optional(text),
  direction: z.optional(z.enum(['higher-is-better', 'lower-is-better', 'neutral'])),
};
export const metric = z.strictObject({ ...metricFields, value: z.number() });

const trend = z.strictObject({
  label: text,
  description: text,
  values: z.array(z.number()).check(z.minLength(2), z.maxLength(32)),
});
export const dashboardMetric = z.strictObject({
  ...metricFields,
  value: z.optional(z.number()),
  source: z.optional(reference),
  trend,
});

export function stat(
  context: BlockContext,
  item: z.output<typeof metric>,
  chart?: UiSpecNode,
): UiSpecNode {
  return part(context, `metric-${item.key}`, {
    ...node('ki-stat', [], {
      label: item.label,
      value: item.value,
      ...(item.unit !== undefined && { unit: item.unit }),
      ...(item.delta !== undefined && { delta: item.delta }),
      ...(item.deltaLabel !== undefined && { 'delta-label': item.deltaLabel }),
      ...(item.direction !== undefined && { direction: item.direction }),
    }),
    ...(chart !== undefined && { slots: { chart: [chart] } }),
  });
}

export function trendingStat(
  context: BlockContext,
  item: z.output<typeof dashboardMetric>,
  highlight: boolean,
): UiSpecNode | string {
  if ((item.source === undefined) === (item.value === undefined)) {
    return 'Give each metric one inline value or one named source';
  }
  const row = item.source === undefined ? undefined : hostRows(context, item.source, 1)?.[0];
  const value = row === undefined ? item.value : cellAt(row, 'value');
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return unknownSource(item.source ?? item.key);
  }
  return stat(
    context,
    { ...item, value },
    part(
      context,
      `trend-${item.key}`,
      node('ki-sparkline', [], {
        heading: item.trend.label,
        description: item.trend.description,
        values: JSON.stringify(item.trend.values),
        area: highlight,
        tone: highlight ? 'primary' : 'neutral',
      }),
    ),
  );
}

const points = z.strictObject({
  rows: z.array(z.strictObject({ label: text, value: z.number() })).check(z.maxLength(64)),
});
export const chartFields = {
  title: text,
  description: text,
  data: z.union([source, points]),
  x: z.optional(reference),
  y: z.optional(reference),
  highlight: z.optional(text),
};
export const chartSlot = z.strictObject({
  ...chartFields,
  type: z.enum(['bar', 'line', 'area']),
});

export function plot(
  context: BlockContext,
  name: string,
  chart: Omit<z.output<typeof chartSlot>, 'type'> & { type: 'bar' | 'line' | 'area' | 'bar-list' },
  compact = false,
): UiSpecNode | string {
  const { data } = chart;
  let points = 'rows' in data ? data.rows : undefined;
  if ('source' in data) {
    const rows = hostRows(context, data.source, 64);
    if (rows === undefined) return unknownSource(data.source);
    points = [];
    for (const row of rows) {
      const match = text.safeParse(cellAt(row, chart.x ?? 'label'));
      const value = cellAt(row, chart.y ?? 'value');
      if (!match.success || typeof value !== 'number' || !Number.isFinite(value)) {
        return unknownSource(data.source);
      }
      points.push({ label: match.data, value });
    }
  }
  return part(
    context,
    name,
    node('ki-chart', [], {
      type: chart.type,
      ...(compact && { compact }),
      heading: chart.title,
      'heading-level': context.page ? 2 : 3,
      description: chart.description,
      data: JSON.stringify({ rows: points }),
      x: '{"field":"label","type":"ordinal"}',
      y: '{"field":"value","type":"quantitative"}',
      ...(chart.highlight !== undefined && { highlight: chart.highlight }),
    }),
  );
}
