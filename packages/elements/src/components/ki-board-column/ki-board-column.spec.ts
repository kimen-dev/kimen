import { expect, it, vi } from 'vitest';
import { KiBoardColumn } from './ki-board-column';

vi.mock('@stencil/core', () => ({
  AttrDeserialize: () => vi.fn(),
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Event: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
}));

it('returns the documented count templates before mounting', () => {
  const column = new KiBoardColumn();
  expect(column.countLabel.trim()).toBe('{count} cards');
  expect(column.limitLabel.trim()).toBe('{count} cards, limit {limit}');
  expect(column.overLimitLabel.trim()).toBe('{count} cards, limit {limit}, over limit');
});
