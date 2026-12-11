import { expect, it, vi } from 'vitest';
import { KiBoard } from './ki-board';

vi.mock('@stencil/core', () => ({
  // The locale helpers read Build and call forceUpdate.
  Build: { isBrowser: true, isServer: false },
  Component: () => vi.fn(),
  Element: () => vi.fn(),
  Event: () => vi.fn(),
  Listen: () => vi.fn(),
  Prop: () => vi.fn(),
  State: () => vi.fn(),
  forceUpdate: vi.fn(),
}));

it('cancels the captured pointer gesture on Escape and cannot commit on release', () => {
  const board = new KiBoard();
  const grip = { hasPointerCapture: vi.fn(() => true), releasePointerCapture: vi.fn() };
  const card = { removeAttribute: vi.fn() };
  const origin = { column: 'todo', index: 0 };
  const target = { column: 'doing', index: 1 };
  Reflect.set(board, 'drag', {
    id: 5,
    handle: grip,
    active: true,
    move: { card, id: 'plan', name: 'Plan', origin, target },
  });
  Reflect.set(board, 'lanes', () => []);
  const commit = vi.fn();
  Reflect.set(board, 'finish', commit);
  const event = { key: 'Escape', preventDefault: vi.fn(), composedPath: () => [] };
  const escape = Reflect.get(board, 'onDragKey') as (this: KiBoard, event: unknown) => void;
  escape.call(board, event);
  expect(grip.releasePointerCapture).toHaveBeenCalledWith(5);
  (Reflect.get(board, 'onPointerUp') as (this: KiBoard, event: unknown) => void).call(board, {
    pointerId: 5,
  });
  expect(commit).not.toHaveBeenCalled();
});
