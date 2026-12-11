import { expect, it, vi } from 'vitest';
import { KiBoardColumn } from './ki-board-column';

vi.mock('@stencil/core', () => ({
  // The locale helpers read Build and call forceUpdate.
  Build: { isBrowser: true, isServer: false },
  AttrDeserialize: () => vi.fn(),
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Event: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
  forceUpdate: vi.fn(),
}));

it('returns the documented count templates before mounting', () => {
  const column = new KiBoardColumn();
  expect(column.countLabel.trim()).toBe('{count} cards');
  expect(column.limitLabel.trim()).toBe('{count} cards, limit {limit}');
  expect(column.overLimitLabel.trim()).toBe('{count} cards, limit {limit}, over limit');
});
