import { describe, expect, it } from 'vitest';
import { aggregate, prepareData } from './chart-data';
import { drawBar } from './chart-bar';
import { numericAxis } from './chart-layout';
import { donutArc, donutParts, drawDonut } from './chart-donut';
import { channelFormatter } from './chart-format';
import { extent, linear, nextIndex, stack, ticks } from './chart-math';

describe('chart engine', () => {
  it('maps signed values to a reversed range without overflowing', () => {
    const scale = linear(extent([-1e308, 1e308]), [200, 0]);
    expect([-1e308, 0, 1e308].map(scale)).toEqual([200, 100, 0]);
  });

  it('finds readable ticks that contain the data extent', () => {
    expect(ticks([0, 2104])).toEqual([0, 1000, 2000, 3000]);
    expect(ticks([-1.8, 2.2])).toEqual([-2, -1, 0, 1, 2, 3]);
    expect(ticks([0, 0])).toEqual([0, 1]);
  });

  it('formats numbers and dates using the page locale', () => {
    const compact = channelFormatter({ type: 'quantitative', field: 'runs' }, 'en-US', true);
    const date = channelFormatter(
      {
        type: 'temporal',
        field: 'day',
        format: { dateStyle: 'medium', timeZone: 'America/Los_Angeles' },
      },
      'en-US',
    );
    expect(compact(1500)).toBe('1.5K');
    expect(date('2026-02-02')).toBe('Feb 2, 2026');
  });

  it.each([
    ['sum', 15],
    ['mean', 5],
    ['count', 3],
    ['min', 2],
    ['max', 9],
  ] as const)('computes a %s across observations', (operation, expected) => {
    expect(aggregate([2, 4, 9], operation)).toBe(expected);
  });

  it('groups observations before aggregating and preserves series color on filtering', () => {
    const x = { type: 'nominal', field: 'day' } as const;
    const y = { type: 'quantitative', field: 'value', aggregate: 'sum' } as const;
    const rows = [
      { day: 'Mon', team: 'A', value: 2 },
      { day: 'Mon', team: 'B', value: 3 },
      { day: 'Mon', team: 'B', value: 8 },
    ];
    const palette = new Map<string | number | boolean | null, number>();
    const color = { field: 'team' };
    const unfiltered = prepareData(rows, 'bar', x, y, color, palette, 'Other');
    const filtered = prepareData(rows.slice(1), 'bar', x, y, color, palette, 'Other');
    expect(unfiltered.bands[0]?.values.map(({ value, series }) => [value, series.slot])).toEqual([
      [2, 1],
      [11, 2],
    ]);
    expect(filtered.bands[0]?.values[0]?.series.slot).toBe(2);
  });

  it('stacks positive and negative values independently', () => {
    expect(stack([3, -2, 7, -1])).toEqual([
      { start: 0, end: 3 },
      { start: 0, end: -2 },
      { start: 3, end: 10 },
      { start: -2, end: -3 },
    ]);
  });

  it('draws a closed ring even when one slice occupies an entire circle', () => {
    const path = donutArc([0, 0], 32, 50, 0, 2 * Math.PI);
    expect(path.match(/A/g)).toHaveLength(4);
    expect(path.match(/Z/g)).toHaveLength(2);
    expect(donutArc([0, 0], 32, 50, 0, Math.PI).match(/A/g)).toHaveLength(2);
  });

  it('moves within the available values and mirrors horizontal navigation in RTL', () => {
    expect(nextIndex('ArrowRight', -1, 3, false)).toBe(0);
    expect(nextIndex('ArrowLeft', 0, 3, true)).toBe(1);
    expect(nextIndex('End', 0, 3, true)).toBe(2);
    expect(nextIndex('ArrowDown', 2, 3, false)).toBe(2);
    expect(nextIndex('Home', 2, 3, false)).toBe(0);
    expect(nextIndex('Escape', 1, 3, false)).toBe(-1);
  });
});

describe('chart review regressions', () => {
  const x = { type: 'ordinal', field: 'day' } as const;
  const y = { type: 'quantitative', field: 'value' } as const;

  it.each(['bar', 'line', 'area'] as const)(
    'sums repeated %s observations and keeps missing bands',
    (type) => {
      const model = prepareData(
        [
          { day: 'Mon', value: 1 },
          { day: 'Mon', value: 30 },
          { day: 'Tue', value: null },
          { day: 'Wed', value: 2 },
        ],
        type,
        x,
        y,
        undefined,
        new Map(),
        'Other',
      );
      expect(
        model.bands.map(({ category, values }) => [category, values.map(({ value }) => value)]),
      ).toEqual([
        ['Mon', [31]],
        ['Tue', []],
        ['Wed', [2]],
      ]);
    },
  );

  it('retains coincident scatter observations without an explicit aggregation', () => {
    const rows = [
      { day: 1, value: 2, size: 3 },
      { day: 1, value: 2, size: 9 },
    ];
    const model = prepareData(
      rows,
      'scatter',
      { ...x, type: 'quantitative' },
      y,
      undefined,
      new Map(),
      'Other',
    );
    expect(model.bands.flatMap(({ values }) => values.map(({ row }) => row))).toEqual(rows);
  });

  it('maps close large observations to distinct positions and keeps the ticks enclosing them', () => {
    const domain = [1000000000000.001, 1000000000000.002] as const;
    const axis = numericAxis(domain, [200, 0]);
    expect(axis.values[0]).toBeLessThanOrEqual(domain[0]);
    expect(axis.values.at(-1)).toBeGreaterThanOrEqual(domain[1]);
    expect(new Set(axis.values).size).toBe(axis.values.length);
    expect(axis.at(domain[0])).toBeGreaterThan(axis.at(domain[1]));
  });

  it('gives distinct small ticks distinct decimal labels', () => {
    const axis = numericAxis([0.02, 0.04], [200, 0]);
    const format = channelFormatter(y, 'en-US', true);
    expect([0.02, 0.04].map((value) => format(value, axis.interval))).toEqual(['0.02', '0.04']);
  });

  it('keeps an extreme mean finite and identifies unrepresentable totals', () => {
    expect(aggregate([1e308, 1e308], 'mean')).toBe(1e308);
    expect(aggregate([1e308, 1e308, -1e308], 'sum')).toBeCloseTo(1e308);
    expect(aggregate([1e308, 1e308], 'sum')).toBeUndefined();
  });

  it('keeps the second bar segment visible when the stack total overflows', () => {
    const segments = stack([1e308, 1e308]);
    expect(segments).toEqual([
      { start: 0, end: 1 },
      { start: 1, end: 2 },
    ]);
  });

  it('does not fold a real category based on the localized Other label', () => {
    const rows = ['A', 'B', 'C', 'D', 'E', 'F'].map((day, value) => ({ day, value: value + 1 }));
    const { bands } = prepareData(rows, 'donut', x, y, undefined, new Map(), 'B');
    expect(
      donutParts(bands, 'B', x, y).parts.map(({ category, label, value }) => [
        label ?? category,
        value,
      ]),
    ).toEqual([
      ['A', 1],
      ['B', 2],
      ['C', 3],
      ['D', 4],
      ['B', 11],
    ]);
  });

  it('draws equal shares when the donut total exceeds the numeric range', () => {
    const { bands, series } = prepareData(
      [
        { day: 'A', value: 1e308 },
        { day: 'B', value: 1e308 },
      ],
      'donut',
      x,
      y,
      undefined,
      new Map(),
      'Other',
    );
    const { parts, total } = donutParts(bands, 'Other', x, y);
    const plot = drawDonut(
      {
        bands,
        series,
        width: 300,
        height: 168,
        rtl: false,
        xText: String,
        xTick: String,
        yText: String,
        yTick: String,
      },
      parts,
      -1,
      total,
    );
    expect(plot.targets.map(({ arc }) => [arc?.start, arc?.end])).toEqual([
      [0, Math.PI],
      [Math.PI, Math.PI * 2],
    ]);
  });

  it('lays out 150,000 direct-host categories without spreading them as arguments', () => {
    const bands = Array.from({ length: 150_000 }, (_, category) => ({ category, values: [] }));
    const plot = drawBar(
      {
        bands,
        series: [],
        width: 300,
        height: 200,
        rtl: false,
        xText: String,
        xTick: String,
        yText: String,
        yTick: String,
      },
      -1,
      false,
      false,
    );
    expect(plot.targets.at(-1)?.title).toBe('149999');
    expect(plot.targets.at(-1)?.box?.[2]).toBeGreaterThanOrEqual(24);
  });
});
