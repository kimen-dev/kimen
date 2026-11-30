import { describe, expect, it } from 'vitest';
import { aggregate, prepareData } from './chart-data';
import { donutArc } from './chart-donut';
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
