import { describe, expect, it } from 'vitest';
import { keyboardDestination, type BoardPosition } from './ki-board.move';

const lanes = [
  { id: 'todo', cardIds: ['plan', 'test'] },
  { id: 'doing', cardIds: ['build'] },
];
const start: BoardPosition = { column: 'todo', index: 0 };

describe('board destinations', () => {
  it('uses the final index after excluding the moving card', () => {
    const doing = keyboardDestination(lanes, 'plan', start, 'ArrowRight', false);
    expect(doing).toEqual({ column: 'doing', index: 0 });
    if (!doing) throw new Error('No keyboard destination');
    expect(keyboardDestination(lanes, 'plan', doing, 'ArrowDown', false)).toEqual({
      column: 'doing',
      index: 1,
    });
    expect(keyboardDestination(lanes, 'plan', start, 'ArrowDown', false)).toEqual({
      column: 'todo',
      index: 1,
    });
  });

  it('respects direction and keeps positions in bounds', () => {
    expect(keyboardDestination(lanes, 'plan', start, 'ArrowLeft', true)).toEqual({
      column: 'doing',
      index: 0,
    });
    expect(keyboardDestination(lanes, 'plan', start, 'ArrowUp', true)).toEqual(start);
    expect(keyboardDestination(lanes, 'plan', start, 'Tab', true)).toBeUndefined();
  });
});
