import { describe, expect, it } from 'vitest';
import { channelFormatter } from './chart-format';
import { gridIndex, prepareGrid, sequentialStep } from './chart-grid';
import { prepareBarList, rankedRows } from './chart-bar-list';

const x = { type: 'ordinal', field: 'hour' } as const;
const y = { type: 'nominal', field: 'day' } as const;
const color = { type: 'quantitative', field: 'runs' } as const;

describe('chart matrices and rankings', () => {
  it('maps signed values to six sequential steps and reserves zero for missing', () => {
    expect([undefined, -10, 0, 10].map((value) => sequentialStep(value, [-10, 10]))).toEqual([
      0, 1, 4, 6,
    ]);
    expect(sequentialStep(0, [0, 0])).toBe(3);
    expect(sequentialStep(0, [-1e308, 1e308])).toBe(4);
  });

  it('aggregates repeated cells and keeps missing coordinates', () => {
    const grid = prepareGrid(
      [
        { hour: '09', day: 'Mon', runs: 0 },
        { hour: '09', day: 'Mon', runs: 2 },
        { hour: '10', day: 'Tue', runs: 9 },
      ],
      x,
      y,
      color,
    );
    expect(grid.cells.map((cell) => cell.datum?.value)).toEqual([2, undefined, undefined, 9]);
  });

  it('preserves small exact readings and honors explicit precision', () => {
    const format = channelFormatter(color, 'en');
    expect([0.0001, 0.0004].map((value) => format(value))).toEqual(['0.0001', '0.0004']);
    expect(channelFormatter({ ...color, format: { maximumFractionDigits: 2 } }, 'en')(0.0004)).toBe(
      '0',
    );
  });

  it('moves vertically within the column and stops at horizontal edges in RTL', () => {
    expect(gridIndex('ArrowDown', 2, 6, 3, true)).toBe(5);
    expect(gridIndex('ArrowLeft', 2, 6, 3, true)).toBe(2);
    expect(gridIndex('ArrowRight', 4, 6, 3, true)).toBe(3);
    expect(gridIndex('End', 0, 6, 3, false)).toBe(5);
  });

  it('ranks values, keeps signed geometry, and omits conflicting grouped destinations', () => {
    const model = prepareBarList(
      [
        { hour: 'a', runs: -2 },
        { hour: 'b', runs: 1, url: '/one' },
        { hour: 'b', runs: 3, url: '/two' },
        { hour: 'c', runs: 4, url: '/three' },
      ],
      x,
      color,
      { field: 'url' },
    );
    const rows = rankedRows(model);
    expect(rows.map(({ category, href }) => [category, href])).toEqual([
      ['b', undefined],
      ['c', '/three'],
      ['a', undefined],
    ]);
    expect(rows.at(-1)?.start).toBe(0);
    expect(rows.at(-1)?.size).toBeCloseTo(100 / 3);
  });
});
