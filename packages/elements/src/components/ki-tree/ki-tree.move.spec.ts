import { describe, expect, it } from 'vitest';

import {
  currentPosition,
  isWithin,
  keyboardDestination,
  moveAnnouncement,
  moveDirection,
  pointerDestination,
  pointerPlacement,
  samePosition,
  type Place,
} from './ki-tree.move';

interface Node extends Place<Node> {
  id: string;
}

function node(id: string, children: Node[] = []): Node {
  const row: Node = { id, parent: undefined, children };
  for (const child of children) child.parent = row;
  return row;
}

// Files: src (ki-dialog.ts, ki-menu.ts), package.json, README.md
function files() {
  const dialog = node('ki-dialog.ts');
  const menu = node('ki-menu.ts');
  const src = node('src', [dialog, menu]);
  const pkg = node('package.json');
  const readme = node('README.md');
  return { roots: [src, pkg, readme], src, dialog, menu, pkg, readme };
}

const where = (destination: { parent: Node | undefined; index: number } | undefined) =>
  destination && { parent: destination.parent?.id, index: destination.index };

describe('S30 pointer destinations', () => {
  it('S30 puts a row before or after a sibling, counting without the moving row', () => {
    const { roots, pkg, readme } = files();
    expect(where(pointerDestination(roots, readme, pkg, 'before'))).toEqual({
      parent: undefined,
      index: 1,
    });
    expect(where(pointerDestination(roots, readme, pkg, 'after'))).toEqual({
      parent: undefined,
      index: 2,
    });
    expect(where(pointerDestination(roots, pkg, readme, 'before'))).toEqual({
      parent: undefined,
      index: 1,
    });
    expect(where(pointerDestination(roots, pkg, readme, 'after'))).toEqual({
      parent: undefined,
      index: 2,
    });
  });

  it('S30 appends to or prepends into a branch', () => {
    const { roots, src, readme, dialog } = files();
    expect(where(pointerDestination(roots, readme, src, 'end'))).toEqual({
      parent: 'src',
      index: 2,
    });
    expect(where(pointerDestination(roots, readme, src, 'start'))).toEqual({
      parent: 'src',
      index: 0,
    });
    expect(where(pointerDestination(roots, dialog, src, 'end'))).toEqual({
      parent: 'src',
      index: 1,
    });
  });

  it('S30 refuses to enter a row without items', () => {
    const { roots, pkg, readme } = files();
    expect(pointerDestination(roots, readme, pkg, 'end')).toBeUndefined();
  });

  it('S42 never drops a branch onto itself or its descendants', () => {
    const { roots, src, dialog } = files();
    expect(pointerDestination(roots, src, src, 'before')).toBeUndefined();
    expect(pointerDestination(roots, src, dialog, 'after')).toBeUndefined();
    expect(pointerDestination(roots, src, dialog, 'end')).toBeUndefined();
    expect(isWithin(dialog, src)).toBe(true);
    expect(isWithin(src, dialog)).toBe(false);
  });
});

describe('S30 pointer placement', () => {
  it.each([
    [2, 32, false, false, 'before'],
    [20, 32, false, false, 'after'],
    [2, 32, true, true, 'before'],
    [20, 32, true, true, 'start'],
    [4, 32, true, false, 'before'],
    [16, 32, true, false, 'end'],
    [30, 32, true, false, 'after'],
    [0, 0, false, false, 'before'],
  ] as const)(
    'offset %i of %i, branch %s, expanded %s is %s',
    (offset, size, branch, open, want) => {
      expect(pointerPlacement(offset, size, branch, open)).toBe(want);
    },
  );
});

describe('S32 keyboard destinations', () => {
  it('S32 moves among siblings with the final index', () => {
    const { roots, pkg } = files();
    expect(where(keyboardDestination(roots, pkg, 'up'))).toEqual({ parent: undefined, index: 0 });
    expect(where(keyboardDestination(roots, pkg, 'down'))).toEqual({
      parent: undefined,
      index: 2,
    });
  });

  it('S33 stops at the edges of a level', () => {
    const { roots, src, readme, dialog, menu } = files();
    expect(keyboardDestination(roots, src, 'up')).toBeUndefined();
    expect(keyboardDestination(roots, readme, 'down')).toBeUndefined();
    expect(keyboardDestination(roots, dialog, 'up')).toBeUndefined();
    expect(keyboardDestination(roots, menu, 'down')).toBeUndefined();
    expect(keyboardDestination(roots, src, 'out')).toBeUndefined();
  });

  it('S32 leaves a branch after it and enters the previous branch last', () => {
    const { roots, pkg, dialog } = files();
    expect(where(keyboardDestination(roots, dialog, 'out'))).toEqual({
      parent: undefined,
      index: 1,
    });
    expect(where(keyboardDestination(roots, pkg, 'in'))).toEqual({ parent: 'src', index: 2 });
  });

  it('S32 only enters a previous sibling that already has items', () => {
    const { roots, readme, src } = files();
    expect(keyboardDestination(roots, readme, 'in')).toBeUndefined();
    expect(keyboardDestination(roots, src, 'in')).toBeUndefined();
  });

  it('S33 treats a destination equal to the current position as unchanged', () => {
    const { roots, pkg } = files();
    expect(samePosition(currentPosition(roots, pkg), { parent: undefined, index: 1 })).toBe(true);
    expect(samePosition(currentPosition(roots, pkg), { parent: undefined, index: 0 })).toBe(false);
  });

  it.each([
    ['ArrowUp', false, 'up'],
    ['ArrowDown', true, 'down'],
    ['ArrowLeft', false, 'out'],
    ['ArrowRight', false, 'in'],
    ['ArrowLeft', true, 'in'],
    ['ArrowRight', true, 'out'],
    ['Home', false, undefined],
  ] as const)('S32 maps %s (rtl %s) to %s', (key, rtl, want) => {
    expect(moveDirection(key, rtl)).toBe(want);
  });
});

describe('S34 announcements', () => {
  it('S34 substitutes every placeholder once without rewriting content', () => {
    expect(
      moveAnnouncement('{item} to {parent}, position {position}', {
        item: '{position} notes',
        parent: 'Files',
        position: 2,
      }),
    ).toBe('{position} notes to Files, position 2');
  });
});
