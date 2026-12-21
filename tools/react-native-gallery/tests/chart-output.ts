import type { ChartDatum, ChartField, KiChartProps } from '@kimen/react-native/ki-chart';
import { processColor } from 'react-native';
import type { ColorValue } from 'react-native';
import type { TestInstance } from 'test-renderer';
import { visible } from './rendered-invariants';

type Reading = readonly (string | number)[];

function expectedReadings(props: KiChartProps): Reading[] {
  const { type, x, y, color, label, summary, statuses, markers, links, nodes, domain, binWidth } =
    props;
  const rows = props.data?.rows ?? [];
  if (type === 'sankey') {
    const names = new Map(nodes?.map(({ id, label }) => [id, label]));
    return (links ?? []).map(({ source, target, value }) => [
      `Source ${names.get(source)}`,
      `Target ${names.get(target)}`,
      'Value',
      value,
    ]);
  }
  if (type === 'histogram' && x && domain && binWidth) {
    const [min, max] = domain;
    const readings: Reading[] = [];
    for (let from = min; from < max; from += binWidth) {
      const to = Math.min(max, from + binWidth);
      const count = rows.filter((row) => {
        const sample = Number(row[x.field]);
        return sample >= from && (sample < to || (to === max && sample === to));
      }).length;
      readings.push([`Range ${from}–${to}`, 'Count', count]);
    }
    return readings.concat(
      (markers ?? []).map(({ label, value }) => [label, 'Reference value', value]),
    );
  }
  if (type === 'donut' && x && y) {
    const totals = new Map<string, number>();
    for (const row of rows) {
      const category = String(row[x.field]);
      totals.set(category, (totals.get(category) ?? 0) + Number(row[y.field]));
    }
    return [...totals].map(([category, value]) => [category, y.field, value]);
  }
  function cells(row: ChartDatum, channel: ChartField | undefined): Reading {
    if (!channel || row[channel.field] == null) return [];
    const value = row[channel.field];
    return [
      'title' in channel && typeof channel.title === 'string' ? channel.title : channel.field,
      typeof value === 'number' ? value : String(value),
    ];
  }
  return rows.flatMap((row) => {
    if (type === 'tracker' && color) {
      const code = String(row[color.field]);
      return [
        [
          ...cells(row, y),
          ...cells(row, x),
          statuses?.[code]?.label ?? code,
          ...cells(row, summary),
        ],
      ];
    }
    const primary = [
      ...cells(row, x),
      ...cells(row, y),
      ...cells(row, color),
      ...cells(row, label),
    ];
    if (type === 'combo' && props.line) {
      const value = row[props.line.field];
      if (typeof value === 'number') return [primary, [...cells(row, x), props.line.label, value]];
    }
    return [primary];
  });
}

function hasPaint(value: unknown) {
  const raw =
    typeof value === 'object' && value !== null && 'payload' in value ? value.payload : value;
  const packed = typeof raw === 'number' ? raw : processColor(raw as ColorValue | undefined);
  return typeof packed === 'number' && packed >>> 24 !== 0;
}

export function inspectChart(
  example: TestInstance,
  props: KiChartProps,
  report: (part: string) => void,
) {
  const reading = expectedReadings(props);
  const table = example.queryAll(
    ({ props: host }) => host['role'] === 'list' && host['accessibilityLabel'] === props.heading,
  )[0];
  const rows =
    table
      ?.queryAll(({ type }) => type === 'Text')
      .filter(visible)
      .map((text) => text.children.filter((child) => typeof child === 'string').join('')) ?? [];
  const format = new Intl.NumberFormat('en');
  for (const row of reading) {
    if (
      !rows.some((text) =>
        row.every((cell) =>
          typeof cell === 'number'
            ? Array.from(
                text.matchAll(/-?(?:\d{1,3}(?:,\d{3})+|\d+)(?:\.\d+)?/gu),
                ([value]) => value,
              ).includes(format.format(cell))
            : text.includes(cell),
        ),
      )
    )
      report(`data view should include ${row.join(' ')}`);
  }

  const marks = example.queryAll(
    (node) =>
      /^RNSVG(?:Circle|Path|Polygon|Rect|Polyline)$/u.test(node.type) &&
      visible(node) &&
      (hasPaint(node.props['fill']) || hasPaint(node.props['stroke'])),
  );
  if (props.type === 'bar-list') {
    const bars = example.queryAll(
      ({ props: host }) =>
        typeof host['style']?.width === 'string' &&
        host['style'].width.endsWith('%') &&
        host['style'].position === 'absolute' &&
        typeof host['style'].backgroundColor === 'string' &&
        (props.compact
          ? host['style'].opacity !== undefined
          : typeof host['style'].height === 'number'),
    );
    if (bars.length !== reading.length) report(`should paint ${reading.length} ranked bars`);
  } else if (props.type === 'funnel') {
    const field = props.y?.field;
    const authored = (props.data?.rows ?? []).map((row) => Number(row[field ?? '']));
    // Native rotates the same bar geometry to the inline axis. The first
    // rounded cap ends at the bar's full length.
    const lengths = marks.flatMap(({ props: mark }) => {
      const cap = /^M0,0V[^Q]+Q0,-([\d.]+)/u.exec(String(mark['d']));
      return cap ? [Number(cap[1])] : [];
    });
    const maximum = Math.max(...authored);
    const longest = Math.max(...lengths);
    if (
      lengths.length !== authored.length ||
      authored.some(
        (value, index) => Math.abs((lengths[index] ?? 0) / longest - value / maximum) > 0.001,
      )
    )
      report('painted funnel widths should match the authored values');
  } else if (!marks.length) {
    report('should paint data marks');
  }
  return reading.length + 1;
}
