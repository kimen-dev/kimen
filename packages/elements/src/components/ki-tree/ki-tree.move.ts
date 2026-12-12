/** A row's place in the hierarchy. Rows keep their children in reading order. */
export interface Place<T> {
  parent: T | undefined;
  children: T[];
}

/**
 * A position among the item children of one parent. `parent` is undefined for
 * the tree itself. `index` counts after the moving row is taken out.
 */
export interface Destination<T> {
  parent: T | undefined;
  index: number;
}

export type DropPlacement = 'before' | 'after' | 'start' | 'end';

export type MoveDirection = 'up' | 'down' | 'out' | 'in';

function siblings<T extends Place<T>>(roots: readonly T[], row: T): readonly T[] {
  return row.parent ? row.parent.children : roots;
}

/** Whether `row` is `ancestor` or sits anywhere below it. */
export function isWithin<T extends Place<T>>(row: T, ancestor: T): boolean {
  for (let node: T | undefined = row; node; node = node.parent) {
    if (node === ancestor) return true;
  }
  return false;
}

export function currentPosition<T extends Place<T>>(roots: readonly T[], row: T): Destination<T> {
  return { parent: row.parent, index: siblings(roots, row).indexOf(row) };
}

export function samePosition<T>(a: Destination<T>, b: Destination<T>): boolean {
  return a.parent === b.parent && a.index === b.index;
}

/**
 * Where a pointer placement over `target` puts `moving`. A row never lands
 * inside itself or its own descendants.
 */
export function pointerDestination<T extends Place<T>>(
  roots: readonly T[],
  moving: T,
  target: T,
  placement: DropPlacement,
): Destination<T> | undefined {
  if (isWithin(target, moving)) return undefined;
  if (placement === 'start' || placement === 'end') {
    if (target.children.length === 0) return undefined;
    const count = target.children.filter((child) => child !== moving).length;
    return { parent: target, index: placement === 'start' ? 0 : count };
  }
  const others = siblings(roots, target).filter((row) => row !== moving);
  const at = others.indexOf(target);
  return { parent: target.parent, index: placement === 'before' ? at : at + 1 };
}

/**
 * Which part of a row the pointer is over. An expanded branch offers only
 * the position before it and the start of its children, because its lower
 * edge borders the first child. A collapsed branch also accepts a drop in
 * its middle, which appends to its children.
 */
export function pointerPlacement(
  offset: number,
  size: number,
  branch: boolean,
  expanded: boolean,
): DropPlacement {
  const ratio = size > 0 ? offset / size : 0;
  if (!branch) return ratio < 0.5 ? 'before' : 'after';
  if (expanded) return ratio < 0.5 ? 'before' : 'start';
  if (ratio < 0.25) return 'before';
  return ratio >= 0.75 ? 'after' : 'end';
}

/**
 * The destination one keyboard step away. `out` leaves the parent and lands
 * after it, `in` enters the previous sibling's children as the last one.
 * Only a row that already has children accepts an item.
 */
export function keyboardDestination<T extends Place<T>>(
  roots: readonly T[],
  moving: T,
  direction: MoveDirection,
): Destination<T> | undefined {
  const row = siblings(roots, moving);
  const at = row.indexOf(moving);
  if (direction === 'up') return at > 0 ? { parent: moving.parent, index: at - 1 } : undefined;
  if (direction === 'down') {
    return at >= 0 && at < row.length - 1 ? { parent: moving.parent, index: at + 1 } : undefined;
  }
  if (direction === 'out') {
    const parent = moving.parent;
    return parent
      ? { parent: parent.parent, index: siblings(roots, parent).indexOf(parent) + 1 }
      : undefined;
  }
  const previous = at > 0 ? row[at - 1] : undefined;
  return previous && previous.children.length > 0
    ? { parent: previous, index: previous.children.length }
    : undefined;
}

/** Substitutes the documented placeholders without rewriting label content. */
export function moveAnnouncement(
  template: string,
  values: { item: string; parent: string; position: number },
): string {
  const text: Record<string, string> = {
    item: values.item,
    parent: values.parent,
    position: String(values.position),
  };
  return template.replace(
    /\{(item|parent|position)\}/gu,
    (token, key: string) => text[key] ?? token,
  );
}

/** Maps an Alt+arrow key to a move, given the reading direction. */
export function moveDirection(key: string, rtl: boolean): MoveDirection | undefined {
  if (key === 'ArrowUp') return 'up';
  if (key === 'ArrowDown') return 'down';
  if (key === 'ArrowLeft') return rtl ? 'in' : 'out';
  if (key === 'ArrowRight') return rtl ? 'out' : 'in';
  return undefined;
}
