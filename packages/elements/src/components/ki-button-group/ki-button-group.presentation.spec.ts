import { describe, expect, it } from 'vitest';
import { groupButtonOverrides } from './ki-button-group.presentation';

describe('group button overrides', () => {
  it('shares the first attached button presentation while keeping its own props authored', () => {
    expect(
      groupButtonOverrides({
        attached: true,
        first: true,
        firstSize: 'sm',
        firstVariant: 'primary',
      }),
    ).toEqual({ size: undefined, variant: undefined });
    expect(
      groupButtonOverrides({
        attached: true,
        first: false,
        firstSize: 'sm',
        firstVariant: 'primary',
      }),
    ).toEqual({ size: 'sm', variant: 'primary' });
    expect(groupButtonOverrides({ attached: true, first: false })).toEqual({
      size: 'md',
      variant: 'secondary',
    });
  });

  it('applies a valid explicit size independently of attachment', () => {
    expect(groupButtonOverrides({ attached: false, first: false, size: 'lg' })).toEqual({
      size: 'lg',
      variant: undefined,
    });
    expect(groupButtonOverrides({ attached: false, first: false, size: 'wide' })).toEqual({
      size: undefined,
      variant: undefined,
    });
  });
});
