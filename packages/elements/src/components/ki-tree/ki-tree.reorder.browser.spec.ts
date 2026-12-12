// @spec:122-ki-tree
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineTreeItem } from '../../../dist/components/ki-tree-item.js';
import { defineCustomElement as defineTree } from '../../../dist/components/ki-tree.js';

interface Point {
  x: number;
  y: number;
}

const browser = commands as unknown as {
  pressAndReleasePointer(
    start: Point,
    end: Point,
    whilePressed?: { key?: string; milliseconds?: number },
  ): Promise<void>;
};

interface Position {
  parent: string | null;
  index: number;
}
interface Request {
  item: string;
  from: Position;
  to: Position;
}

const styles = document.createElement('style');
const fixture = document.createElement('main');

// README.md, package.json and a closed src branch.
const flat = `
  <ki-tree-item id="readme">README.md</ki-tree-item>
  <ki-tree-item id="package">package.json</ki-tree-item>
  <ki-tree-item id="src">src
    <ki-tree-item id="dialog">ki-dialog.ts</ki-tree-item>
  </ki-tree-item>
`;
// An open src branch, then package.json and README.md.
const nested = `
  <ki-tree-item id="src" expanded>src
    <ki-tree-item id="dialog">ki-dialog.ts</ki-tree-item>
  </ki-tree-item>
  <ki-tree-item id="package">package.json</ki-tree-item>
  <ki-tree-item id="readme">README.md</ki-tree-item>
`;
const ids = ['readme', 'package', 'src', 'dialog', 'archive'];

beforeAll(() => {
  defineTreeItem();
  defineTree();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  document.querySelector('[data-ki-announcer]')?.remove();
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function item(id: string): HTMLElement {
  const element = fixture.querySelector<HTMLElement>(`ki-tree-item#${id}`);
  if (!element) throw new Error(`Missing tree item #${id}`);
  return element;
}

function row(id: string): HTMLElement {
  const element = item(id).shadowRoot?.querySelector<HTMLElement>('[part="row"]');
  if (!element) throw new Error(`Missing row of #${id}`);
  return element;
}

function treeElement(): HTMLElement {
  const element = fixture.querySelector<HTMLElement>('ki-tree');
  if (!element) throw new Error('Missing tree');
  return element;
}

async function mount(items = flat, attributes = 'reorderable'): Promise<HTMLElement> {
  fixture.innerHTML = `<ki-tree label="Files" ${attributes}>${items}</ki-tree>`;
  for (const id of ids) {
    if (fixture.querySelector(`#${id}`)) {
      await expect
        .poll(() => item(id).shadowRoot?.querySelector('[part="row"]')?.getAttribute('role'))
        .toBe('treeitem');
    }
  }
  return treeElement();
}

function at(id: string, y = 0.5): Point {
  const box = row(id).getBoundingClientRect();
  return { x: box.left + box.width / 2, y: box.top + box.height * y };
}

function idOf(element: Element | null): string | null {
  return element?.id ?? null;
}

function requests(tree: HTMLElement, onMove?: (event: CustomEvent) => void): Request[] {
  const seen: Request[] = [];
  tree.addEventListener('ki-move', (event) => {
    const { detail } = event as CustomEvent<{
      item: Element;
      from: { parent: Element | null; index: number };
      to: { parent: Element | null; index: number };
    }>;
    const position = ({ parent, index }: { parent: Element | null; index: number }) => ({
      parent: idOf(parent),
      index,
    });
    seen.push({
      item: idOf(detail.item) ?? '',
      from: position(detail.from),
      to: position(detail.to),
    });
    onMove?.(event as CustomEvent);
  });
  return seen;
}

function applyMove(
  event: CustomEvent<{ item: HTMLElement; to: { parent: HTMLElement | null; index: number } }>,
) {
  const { item: moved, to } = event.detail;
  const parent = to.parent ?? treeElement();
  const others = [...parent.children].filter(
    (child) => child.localName === 'ki-tree-item' && child !== moved,
  );
  parent.insertBefore(moved, others[to.index] ?? null);
}

function order(parent: Element): (string | null)[] {
  return [...parent.children].filter((child) => child.localName === 'ki-tree-item').map(idOf);
}

// The tree speaks through one shared live region outside its tree role.
function status(): string {
  return document.querySelector('[data-ki-announcer]')?.textContent ?? '';
}

async function focusRow(id: string): Promise<void> {
  row(id).focus();
  await expect.poll(() => item(id).shadowRoot?.activeElement).toBe(row(id));
}

function pointer(type: string, target: Element, point: Point): void {
  target.dispatchEvent(
    new PointerEvent(type, {
      bubbles: true,
      composed: true,
      pointerId: 7,
      isPrimary: true,
      button: 0,
      buttons: type === 'pointerup' ? 0 : 1,
      clientX: point.x,
      clientY: point.y,
    }),
  );
}

function selections(tree: HTMLElement): unknown[] {
  const seen: unknown[] = [];
  tree.addEventListener('ki-selection-change', (event) => seen.push(event));
  return seen;
}

it.each([
  ['readme', 'package', 0.8, { parent: null, index: 0 }, { parent: null, index: 1 }],
  ['package', 'readme', 0.2, { parent: null, index: 1 }, { parent: null, index: 0 }],
  ['readme', 'src', 0.5, { parent: null, index: 0 }, { parent: 'src', index: 1 }],
] as const)(
  'S30 reports a drag of %s onto %s at %f as one move request and leaves the markup',
  async (moving, target, depth, from, to) => {
    const tree = await mount();
    const seen = requests(tree);
    const picked = selections(tree);
    const before = order(tree);

    await browser.pressAndReleasePointer(at(moving), at(target, depth));

    await expect.poll(() => seen.length).toBe(1);
    expect(seen).toEqual([{ item: moving, from, to }]);
    expect(order(tree)).toEqual(before);
    expect(picked).toHaveLength(0);
    expect(fixture.querySelector('[data-ki-tree-drop], [data-ki-tree-picked]')).toBeNull();
  },
);

it('S31 cancels an active drag with Escape and announces it', async () => {
  const tree = await mount();
  const seen = requests(tree);

  await browser.pressAndReleasePointer(at('readme'), at('package', 0.8), { key: 'Escape' });

  await expect.poll(() => status()).toBe('Move cancelled: README.md');
  expect(seen).toEqual([]);
  expect(fixture.querySelector('[data-ki-tree-drop], [data-ki-tree-picked]')).toBeNull();
});

it.each([
  ['package', '{ArrowUp}', { parent: null, index: 0 }],
  ['package', '{ArrowDown}', { parent: null, index: 2 }],
  ['package', '{ArrowRight}', { parent: 'src', index: 1 }],
  ['dialog', '{ArrowLeft}', { parent: null, index: 1 }],
] as const)('S32 requests the move of %s on Alt with %s', async (moving, key, to) => {
  const tree = await mount(nested);
  const seen = requests(tree);
  await focusRow(moving);

  await userEvent.keyboard(`{Alt>}${key}{/Alt}`);

  expect(seen.map((entry) => ({ item: entry.item, to: entry.to }))).toEqual([{ item: moving, to }]);
});

it('S32 gives the moved row focus again once the host app has moved it', async () => {
  const tree = await mount(nested);
  requests(tree, applyMove);
  await focusRow('package');

  await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');

  await expect.poll(() => order(tree)).toEqual(['package', 'src', 'readme']);
  await expect.poll(() => item('package').shadowRoot?.activeElement).toBe(row('package'));
  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
  await expect.poll(() => order(tree)).toEqual(['src', 'package', 'readme']);
  await expect.poll(() => item('package').shadowRoot?.activeElement).toBe(row('package'));
});

it('S33 requests nothing when the move leaves the position unchanged', async () => {
  const tree = await mount(nested);
  const seen = requests(tree);
  await focusRow('src');

  await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');

  expect(seen).toEqual([]);
  expect(status()).toBe('');
});

it('S34 announces a keyboard move politely', async () => {
  const tree = await mount(nested);
  await focusRow('package');

  await userEvent.keyboard('{Alt>}{ArrowUp}{/Alt}');

  await expect.poll(() => status()).toBe('Move requested: package.json to Files, position 1');
  expect(document.querySelector('[data-ki-announcer]')?.getAttribute('role')).toBe('status');
  expect(tree.querySelector('[role="status"]')).toBeNull();
  expect(tree.shadowRoot?.querySelector('[role="status"]')).toBeNull();
});

it('S35 announces the pickup and each destination of a drag', async () => {
  const tree = await mount(flat);
  const seen = requests(tree);

  pointer('pointerdown', row('readme'), at('readme'));
  pointer('pointermove', row('readme'), { ...at('readme'), y: at('readme').y + 12 });
  await expect.poll(() => status()).toBe('Picked up README.md');

  pointer('pointermove', row('package'), at('package', 0.8));
  await expect.poll(() => status()).toBe('Files, position 2');
  pointer('pointerup', row('package'), at('package', 0.8));
  await expect.poll(() => seen.length).toBe(1);
});

it('S36 announces the cancellation when a handler refuses the move', async () => {
  const tree = await mount(nested);
  const seen = requests(tree, (event) => {
    event.preventDefault();
  });
  await focusRow('package');

  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');

  await expect.poll(() => status()).toBe('Move cancelled: package.json');
  expect(seen).toHaveLength(1);
});

it('S37 offers no reordering to a tree that is not reorderable', async () => {
  const tree = await mount(flat, '');
  const seen = requests(tree);
  await focusRow('package');

  await userEvent.keyboard('{Alt>}{ArrowDown}{/Alt}');
  await browser.pressAndReleasePointer(at('readme'), at('package', 0.8));

  expect(seen).toEqual([]);
  expect(status()).toBe('');
  expect(item('package').hasAttribute('data-ki-reorderable')).toBe(false);
  expect(row('package').hasAttribute('aria-keyshortcuts')).toBe(false);
});

it('S38 keeps the arrow keys moving focus without requesting a move', async () => {
  const tree = await mount(nested);
  const seen = requests(tree);
  const picked = selections(tree);
  await focusRow('package');

  await userEvent.keyboard('{ArrowDown}');

  await expect.poll(() => item('readme').shadowRoot?.activeElement).toBe(row('readme'));
  expect(seen).toEqual([]);
  expect(picked).toHaveLength(0);
});

it('S39 still selects a clicked row in a reorderable tree', async () => {
  const tree = await mount(flat);
  const seen = requests(tree);

  await userEvent.click(row('readme'));

  await expect.poll(() => row('readme').getAttribute('aria-selected')).toBe('true');
  expect(seen).toEqual([]);
});

it('S40 exposes the move shortcuts on movable rows only', async () => {
  const tree = await mount(`${flat}<ki-tree-item id="archive" disabled>archive</ki-tree-item>`);

  await expect
    .poll(() => row('package').getAttribute('aria-keyshortcuts'))
    .toBe('Alt+ArrowUp Alt+ArrowDown Alt+ArrowLeft Alt+ArrowRight');
  expect(row('archive').hasAttribute('aria-keyshortcuts')).toBe(false);
  await expectAccessible(tree);
});

it('S41 does not drag a disabled row', async () => {
  const tree = await mount(`${flat}<ki-tree-item id="archive" disabled>archive</ki-tree-item>`);
  const seen = requests(tree);

  await browser.pressAndReleasePointer(at('archive'), at('package', 0.2));

  expect(seen).toEqual([]);
  expect(status()).toBe('');
});

it('S42 does not drop a branch into its own descendants', async () => {
  const tree = await mount(nested);
  const seen = requests(tree);

  await browser.pressAndReleasePointer(at('src'), at('dialog', 0.5));

  expect(seen).toEqual([]);
  expect(fixture.querySelector('[data-ki-tree-drop]')).toBeNull();
});
