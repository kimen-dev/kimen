import { describe, expect, it } from 'vitest';
import { chipActivation, chipType } from './ki-chip.activation.js';

describe('chip activation', () => {
  it('defaults to filter and toggles only the filter state', () => {
    expect(chipActivation(chipType(undefined), false, false)).toEqual({
      kind: 'change',
      selected: true,
    });
    expect(chipActivation('filter', false, true)).toEqual({ kind: 'change', selected: false });
    expect(chipActivation('assist', false, false)).toEqual({ kind: 'activate' });
  });

  it('blocks every disabled chip kind', () => {
    expect(chipActivation('filter', true, true)).toBeUndefined();
    expect(chipActivation('assist', true, false)).toBeUndefined();
  });
});
