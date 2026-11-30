import { describe, expect, it } from 'vitest';
import { histogramBins } from './chart-histogram';

describe('histogram binning', () => {
  it('counts internal boundaries in the next bin and the final edge in the last bin', () => {
    expect(histogramBins([-1, 0, 10, 20, 30, 31, NaN], [0, 30], 10)).toEqual([
      { start: 0, end: 10, count: 1 },
      { start: 10, end: 20, count: 1 },
      { start: 20, end: 30, count: 2 },
    ]);
  });

  it('uses the requested number of intervals and preserves empty bins', () => {
    expect(histogramBins([0, 6], [0, 6], undefined, 3)).toEqual([
      { start: 0, end: 2, count: 1 },
      { start: 2, end: 4, count: 0 },
      { start: 4, end: 6, count: 1 },
    ]);
  });

  it('handles constant data, extreme finite endpoints and unusable domains', () => {
    expect(histogramBins([2, 2])).toEqual([{ start: 2, end: 3, count: 2 }]);
    expect(histogramBins([-Number.MAX_VALUE, Number.MAX_VALUE], undefined, undefined, 2)).toEqual([
      { start: -Number.MAX_VALUE, end: 0, count: 1 },
      { start: 0, end: Number.MAX_VALUE, count: 1 },
    ]);
    expect(histogramBins([0], [1, 0])).toEqual([]);
    expect(histogramBins([0], [0, 1000], 1)).toEqual([]);
  });

  it('keeps fixed widths when intermediate multiplication would overflow', () => {
    const bins = histogramBins([0, 7.5e307, 9.5e307], [-1e308, 1e308], 9e307);
    expect(bins.map(({ count }) => count)).toEqual([0, 2, 1]);
    expect(bins[1]?.end).toBe(8e307);
  });

  it('keeps decimal boundaries and a shorter final bin', () => {
    expect(histogramBins([0.3, 0.35], [0, 0.35], 0.1).slice(-2)).toEqual([
      { start: 0.2, end: 0.3, count: 0 },
      { start: 0.3, end: 0.35, count: 2 },
    ]);
  });
});

it('places a decimal boundary sample in the next equal-count bin', () => {
  expect(histogramBins([0.3], [0.2, 1.2], undefined, 10).slice(0, 2)).toEqual([
    { start: 0.2, end: 0.3, count: 0 },
    { start: 0.3, end: 0.4, count: 1 },
  ]);
});

it('keeps representable fixed-width edges at large offsets', () => {
  const low = 1e15;
  expect(histogramBins([low, low + 1], [low, low + 2], 1)).toEqual([
    { start: low, end: low + 1, count: 1 },
    { start: low + 1, end: low + 2, count: 1 },
  ]);
});
