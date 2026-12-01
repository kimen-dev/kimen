import { describe, expect, it } from 'vitest';
import { meterBands, meterLevel, thresholdStatus } from './ki-meter.math';

describe('meter geometry and state', () => {
  it('clamps a signed range and computes an overflow-safe fraction', () => {
    expect(meterLevel(-10, 10, -20)).toEqual({ min: -10, max: 10, value: -10, ratio: 0 });
    expect(meterLevel(-1e308, 1e308, 0).ratio).toBe(0.5);
    expect(meterLevel(4, 4, Infinity)).toEqual({ min: 0, max: 100, value: 0, ratio: 0 });
  });

  it('sorts and deduplicates interior bullet boundaries', () => {
    expect(meterBands('600, x, 800, 450, 450, -10', 0, 800)).toEqual([0, 450, 600, 800]);
  });

  it('takes the highest inclusive threshold with valid words and tone', () => {
    const level = meterLevel(0, 100, 90);
    const warning = { at: 90, tone: 'warning', status: 'Near limit' } as const;
    expect(
      thresholdStatus(level, [
        warning,
        { at: 90, tone: 'danger', status: ' ' },
        { at: 95, tone: 'danger', status: 'Over limit' },
        { at: 80, tone: 'success', status: 'Healthy' },
      ]),
    ).toBe(warning);
  });
});
