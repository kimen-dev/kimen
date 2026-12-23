import { required } from '../../../browser-tests/display-structure';
import { expectCardSurface } from '../../../browser-tests/design-rules';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:122-ki-tree
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import {
  doubleClickText,
  expectDragSelectsText,
  expectNoTextSelection,
} from '../../../browser-tests/text-selection';
import { defineCustomElement as defineCheckbox } from '../../../dist/components/ki-checkbox.js';
import { defineCustomElement as defineTreeItem } from '../../../dist/components/ki-tree-item.js';
import { defineCustomElement as defineTree } from '../../../dist/components/ki-tree.js';
import { expectFocused } from '../../../browser-tests/release-focus';

const browser = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  accessibilityTree: () => Promise<
    { role: string; name: string; parentRole: string; parentName: string }[] | null
  >;
  emulateForcedColors: (value: 'active' | 'none' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

const styles = document.createElement('style');
const fixture = document.createElement('main');
const overriddenTokens = [
  '--ki-surface-s2',
  '--ki-surface-primary-low-em',
  '--ki-text-primary-on-primary-light',
];
const fileItems = `
  <ki-tree-item id="source" expanded>Source
    <ki-tree-item id="dialog" selected>Dialog</ki-tree-item>
    <ki-tree-item id="styles">Styles</ki-tree-item>
  </ki-tree-item>
  <ki-tree-item id="tokens">Tokens
    <ki-tree-item id="preview">Preview</ki-tree-item>
  </ki-tree-item>
  <ki-tree-item id="package">Package</ki-tree-item>
  <ki-tree-item id="paths">Paths</ki-tree-item>
  <ki-tree-item id="archived" disabled>Archived
    <ki-tree-item id="legacy">Legacy</ki-tree-item>
  </ki-tree-item>
`;

function mount(items = fileItems, attributes = ''): HTMLElement {
  fixture.innerHTML = `<ki-tree id="files" label="Files" ${attributes}>${items}</ki-tree>`;
  return fixture.firstElementChild as HTMLElement;
}

function item(id: string): HTMLElement {
  const element = fixture.querySelector<HTMLElement>(`ki-tree-item#${id}`);
  if (!element) throw new Error(`Missing tree item #${id}`);
  return element;
}

function part(id: string, name: string) {
  return item(id).shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
}

function paintedPart(id: string, name: string): HTMLElement {
  const element = part(id, name);
  if (!(element instanceof HTMLElement)) throw new Error(`Missing ${name} on #${id}`);
  return element;
}

async function clickPart(id: string, name: string): Promise<void> {
  await expect.poll(() => part(id, name)).toBeInstanceOf(HTMLElement);
  await userEvent.click(paintedPart(id, name));
}

function spinnerVisible(): boolean {
  const spinner = item('tokens').shadowRoot?.querySelector('ki-spinner');
  return (spinner?.getClientRects().length ?? 0) > 0;
}

async function expectRowState(id: string, attribute: string, value: string | null): Promise<void> {
  await expect.poll(() => part(id, 'row')?.getAttribute(attribute)).toBe(value);
}

async function expectRowFocus(id: string): Promise<void> {
  await expect.poll(() => item(id).shadowRoot?.activeElement).toBe(paintedPart(id, 'row'));
}

async function focusItem(id: string): Promise<void> {
  await expectRowState(id, 'role', 'treeitem');
  paintedPart(id, 'row').focus();
  await expectRowFocus(id);
}

function itemEvents(tree: HTMLElement) {
  const events: { type: string; item: HTMLElement }[] = [];
  const record = (event: Event) => {
    events.push({
      type: event.type,
      item: (event as CustomEvent<{ item: HTMLElement }>).detail.item,
    });
  };

  tree.addEventListener('ki-expand', record);
  tree.addEventListener('ki-collapse', record);
  tree.addEventListener('ki-load', record);
  return events;
}

function selectionEvents(tree: HTMLElement) {
  const events: HTMLElement[][] = [];
  tree.addEventListener('ki-selection-change', (event) => {
    events.push((event as CustomEvent<{ selectedItems: HTMLElement[] }>).detail.selectedItems);
  });
  return events;
}

beforeAll(() => {
  defineCheckbox();
  defineTreeItem();
  defineTree();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  fixture.removeAttribute('style');
  for (const token of overriddenTokens) document.documentElement.style.removeProperty(token);
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

it('S1 opens a collapsed branch from the disclosure and emits one expansion event', async () => {
  const events = itemEvents(mount());

  await clickPart('tokens', 'disclosure');

  await expectRowState('tokens', 'aria-expanded', 'true');
  await expect.element(item('preview')).toBeVisible();
  expect(events).toEqual([{ type: 'ki-expand', item: item('tokens') }]);
});

it('S1 closes an expanded branch from the disclosure and emits one collapse event', async () => {
  const events = itemEvents(mount());

  await clickPart('source', 'disclosure');

  await expectRowState('source', 'aria-expanded', 'false');
  await expect.element(item('dialog')).not.toBeVisible();
  expect(events).toEqual([{ type: 'ki-collapse', item: item('source') }]);
});

it('S2 switches the single selection and emits the new selected item', async () => {
  const events = selectionEvents(mount());

  await page.getByRole('treeitem', { name: 'Package', exact: true }).click();

  await expectRowState('package', 'aria-selected', 'true');
  await expectRowState('dialog', 'aria-selected', 'false');
  expect(events).toEqual([[item('package')]]);
});

it('S3 checks the enabled descendants of a branch and leaves a disabled subtree alone', async () => {
  const events = selectionEvents(
    mount(
      `<ki-tree-item id="source" expanded>Source
        <ki-tree-item id="dialog">Dialog</ki-tree-item>
        <ki-tree-item id="styles">Styles</ki-tree-item>
        <ki-tree-item id="archived" disabled expanded>Archived
          <ki-tree-item id="legacy">Legacy</ki-tree-item>
        </ki-tree-item>
      </ki-tree-item>`,
      'selection="multiple"',
    ),
  );

  await clickPart('source', 'checkbox');

  await expectRowState('source', 'aria-checked', 'true');
  await expectRowState('dialog', 'aria-checked', 'true');
  await expectRowState('styles', 'aria-checked', 'true');
  await expectRowState('archived', 'aria-checked', 'false');
  await expectRowState('legacy', 'aria-checked', 'false');
  expect(events).toEqual([[item('source'), item('dialog'), item('styles')]]);
});

it('S3 retains a child clear alongside a parent check in the same update', async () => {
  mount(
    `<ki-tree-item id="branch" expanded>Branch
      <ki-tree-item id="a" selected>A</ki-tree-item>
      <ki-tree-item id="b">B</ki-tree-item>
    </ki-tree-item>`,
    'selection="multiple"',
  );
  await expectRowState('branch', 'aria-checked', 'mixed');
  item('branch').setAttribute('selected', '');
  item('a').removeAttribute('selected');
  await expectRowState('b', 'aria-checked', 'true');
  await expectRowState('a', 'aria-checked', 'false');
  await expectRowState('branch', 'aria-checked', 'mixed');
});

it('S3 S14 exposes a mixed parent when a checked child is cleared', async () => {
  const tree = mount(
    `<ki-tree-item id="source" expanded>Source
      <ki-tree-item id="dialog" selected>Dialog</ki-tree-item>
      <ki-tree-item id="styles" selected>Styles</ki-tree-item>
    </ki-tree-item>`,
    'selection="multiple"',
  );
  const events = selectionEvents(tree);
  await expectRowState('source', 'aria-checked', 'true');

  await clickPart('dialog', 'checkbox');

  await expect.element(tree).toHaveAttribute('aria-multiselectable', 'true');
  await expectRowState('source', 'aria-checked', 'mixed');
  await expectRowState('source', 'aria-selected', null);
  await expectRowState('dialog', 'aria-checked', 'false');
  await expectRowState('styles', 'aria-checked', 'true');
  expect(events).toEqual([[item('styles')]]);
});

it('S4 starts a lazy load once and shows the loading row while expanded', async () => {
  const events = itemEvents(mount('<ki-tree-item id="tokens" lazy>Tokens</ki-tree-item>'));

  await clickPart('tokens', 'disclosure');
  await expect.poll(spinnerVisible).toBe(true);
  await expectRowState('tokens', 'aria-expanded', 'true');
  await clickPart('tokens', 'disclosure');
  await expect.poll(spinnerVisible).toBe(false);
  await clickPart('tokens', 'disclosure');

  await expect.poll(spinnerVisible).toBe(true);
  expect(events.filter(({ type }) => type === 'ki-load')).toEqual([
    { type: 'ki-load', item: item('tokens') },
  ]);
});

it('S5 replaces the loading row with children supplied by the host', async () => {
  mount('<ki-tree-item id="tokens" lazy>Tokens</ki-tree-item>');
  await clickPart('tokens', 'disclosure');
  await expect.poll(spinnerVisible).toBe(true);

  item('tokens').insertAdjacentHTML(
    'beforeend',
    '<ki-tree-item id="palette">Palette</ki-tree-item>',
  );

  await expect.element(page.getByRole('treeitem', { name: 'Palette' })).toBeVisible();
  await expect.poll(spinnerVisible).toBe(false);
});

it('S5 finishes an empty lazy load when the host clears lazy', async () => {
  mount('<ki-tree-item id="tokens" lazy>Tokens</ki-tree-item>');
  await clickPart('tokens', 'disclosure');
  await expect.poll(spinnerVisible).toBe(true);

  item('tokens').removeAttribute('lazy');

  await expect.poll(spinnerVisible).toBe(false);
  await expectRowState('tokens', 'aria-expanded', null);
});

it('S6 follows a native URL without selecting the destination in none mode', async () => {
  const tree = mount(
    '<ki-tree-item id="guide" href="#tree-guide" selected>Guide</ki-tree-item>',
    'selection="none"',
  );
  const events = selectionEvents(tree);
  const previousUrl = location.href;
  await expect.poll(() => part('guide', 'label')).toBeInstanceOf(HTMLAnchorElement);
  expect(paintedPart('guide', 'label')).toHaveAttribute('href', '#tree-guide');

  try {
    await clickPart('guide', 'label');

    await expect.poll(() => location.hash).toBe('#tree-guide');
    await expectRowState('guide', 'aria-selected', null);
    await expectRowState('guide', 'aria-checked', null);
    expect(events).toEqual([]);
  } finally {
    history.replaceState(history.state, '', previousUrl);
  }
});

it('S7 keeps a disabled branch focusable and inert under pointer and keyboard input', async () => {
  const tree = mount();
  const expansion = itemEvents(tree);
  const selection = selectionEvents(tree);
  await focusItem('paths');

  await userEvent.keyboard('{ArrowDown}');
  await expectRowFocus('archived');
  await userEvent.keyboard('{ArrowRight}{Enter} ');
  paintedPart('archived', 'disclosure').click();

  await expectRowState('archived', 'aria-expanded', 'false');
  await expect.element(item('legacy')).not.toBeVisible();
  expect(expansion).toEqual([]);
  expect(selection).toEqual([]);
});

it.each(['dialog', 'styles'])(
  'S8 Tabs to the visible selected %s as the only tab stop',
  async (selected) => {
    const tree = mount();
    const before = document.createElement('button');
    before.textContent = 'Before files';
    before.tabIndex = 0;
    const after = document.createElement('button');
    after.textContent = 'After files';
    after.tabIndex = 0;
    tree.before(before);
    tree.after(after);
    await expectRowState('dialog', 'tabindex', '0');
    if (selected === 'styles') item(selected).setAttribute('selected', '');
    await expectRowState(selected, 'tabindex', '0');
    before.focus();

    await userEvent.tab();
    await expectRowFocus(selected);
    await userEvent.tab();

    await expectFocused(after);
    const tabbableRows = [...tree.querySelectorAll('ki-tree-item')]
      .map((host) => host.shadowRoot?.querySelector('[part="row"][tabindex="0"]'))
      .filter((row) => row != null);
    expect(tabbableRows).toEqual([paintedPart(selected, 'row')]);
    expect(tree.querySelector('[tabindex="0"]')).toBeNull();
  },
);

it.each([
  ['ArrowDown', 'styles', 'tokens'],
  ['ArrowDown', 'tokens', 'package'],
  ['ArrowUp', 'package', 'tokens'],
  ['Home', 'package', 'source'],
  ['End', 'source', 'archived'],
])('S9 %s moves visible focus from %s to %s', async (key, from, target) => {
  mount();
  await focusItem(from);

  await userEvent.keyboard(`{${key}}`);

  await expectRowFocus(target);
  await expectRowState('dialog', 'aria-selected', 'true');
});

it.each([
  ['ltr', 'ArrowRight', 'ArrowLeft'],
  ['rtl', 'ArrowLeft', 'ArrowRight'],
])('S10 follows the branch and parent directions in %s', async (dir, towardChild, towardParent) => {
  fixture.dir = dir;
  mount();
  await focusItem('tokens');

  await userEvent.keyboard(`{${towardChild}}`);
  await expectRowState('tokens', 'aria-expanded', 'true');
  await expectRowFocus('tokens');
  await userEvent.keyboard(`{${towardChild}}`);
  await expectRowFocus('preview');

  await userEvent.keyboard(`{${towardParent}}`);
  await expectRowFocus('tokens');
  await userEvent.keyboard(`{${towardParent}}`);

  await expectRowState('tokens', 'aria-expanded', 'false');
  await expectRowFocus('tokens');
});

it('S10 indents the child toward inline end and mirrors the disclosure in RTL', async () => {
  fixture.dir = 'rtl';
  mount();

  await expect
    .poll(() => {
      const source = part('source', 'label')?.getBoundingClientRect();
      const dialog = part('dialog', 'label')?.getBoundingClientRect();
      const disclosure = part('source', 'disclosure')?.getBoundingClientRect();
      return Boolean(
        source &&
          dialog &&
          disclosure &&
          source.right > dialog.right &&
          disclosure.left >= source.right - 0.5,
      );
    })
    .toBe(true);
});

it('S11 wraps type-ahead over visible item names and skips collapsed descendants', async () => {
  mount(
    `<ki-tree-item id="project">Project</ki-tree-item>
    <ki-tree-item id="package">Package</ki-tree-item>
    <ki-tree-item id="tokens">Tokens<ki-tree-item id="preview">Preview</ki-tree-item></ki-tree-item>
    <ki-tree-item id="paths">Paths</ki-tree-item>`,
  );
  await focusItem('paths');

  await userEvent.keyboard('pa');

  await expectRowFocus('package');
  await expect.element(item('preview')).not.toBeVisible();
});

it.each([
  [' ', 'single', 'aria-selected'],
  ['{Enter}', 'single', 'aria-selected'],
  [' ', 'multiple', 'aria-checked'],
  ['{Enter}', 'multiple', 'aria-checked'],
])('S12 %j activates the focused item in %s mode', async (key, selection, attribute) => {
  const events = selectionEvents(
    mount('<ki-tree-item id="styles">Styles</ki-tree-item>', `selection="${selection}"`),
  );
  await focusItem('styles');

  await userEvent.keyboard(key);

  await expectRowState('styles', attribute, 'true');
  expect(events).toEqual([[item('styles')]]);
});

it('S13 exposes one named tree with branch groups, levels and item states', async () => {
  mount();
  await expect.element(page.getByRole('tree', { name: 'Files', exact: true })).toBeVisible();
  await expectRowState('source', 'aria-level', '1');
  await expectRowState('source', 'aria-expanded', 'true');
  await expectRowState('source', 'aria-owns', paintedPart('source', 'group').id);
  await expectRowState('dialog', 'aria-level', '2');
  await expectRowState('dialog', 'aria-selected', 'true');
  await expectRowState('dialog', 'aria-expanded', null);
  await expectRowState('archived', 'aria-disabled', 'true');
  const snapshot = await browser.ariaSnapshot('#files');

  expect(snapshot).toContain('tree "Files"');
  expect(snapshot).toContain('treeitem "Source"');
  expect(snapshot).toMatch(/- group[^\n]*:\n\s*- treeitem "Dialog"/);
  // Playwright's snapshot resolves aria-owns from the document. The engine
  // can resolve the group in the row's shadow root, so verify that via CDP.
  const nodes = await browser.accessibilityTree();
  if (nodes) {
    expect(nodes).toContainEqual(
      expect.objectContaining({ role: 'group', parentRole: 'treeitem', parentName: 'Source' }),
    );
  }
});

it('S13 honors a name supplied by the author on the item host', async () => {
  mount();
  item('source').setAttribute('aria-label', 'Source files');

  await expect
    .element(page.getByRole('treeitem', { name: 'Source files', exact: true }))
    .toBeVisible();
  expect(item('source').getAttribute('aria-label')).toBe('Source files');
});

it('S15 passes axe with selectable, mixed, disabled and loading rows', async () => {
  mount(
    `<ki-tree-item id="source" expanded>Source
      <ki-tree-item selected>Dialog</ki-tree-item><ki-tree-item>Styles</ki-tree-item>
    </ki-tree-item>
    <ki-tree-item id="tokens" lazy>Tokens</ki-tree-item>
    <ki-tree-item disabled>Archived</ki-tree-item>`,
    'selection="multiple"',
  );
  await expectRowState('source', 'aria-checked', 'mixed');

  await clickPart('tokens', 'disclosure');

  await expect.poll(spinnerVisible).toBe(true);
  await expectAccessible(fixture);
});

it('S16 follows surface and selected foreground overrides on painted rows', async () => {
  mount();
  const { style } = document.documentElement;
  style.setProperty('--ki-surface-s2', 'rgb(230, 240, 250)');
  style.setProperty('--ki-surface-primary-low-em', 'rgb(208, 224, 240)');
  style.setProperty('--ki-text-primary-on-primary-light', 'rgb(20, 40, 60)');
  await clickPart('package', 'row');

  if (matchMedia('(hover: hover)').matches) {
    await userEvent.hover(paintedPart('styles', 'row'));
    await expect
      .poll(() => getComputedStyle(paintedPart('styles', 'row')).backgroundColor)
      .toBe('rgb(230, 240, 250)');
  }
  expect(getComputedStyle(paintedPart('package', 'row')).backgroundColor).toBe(
    'rgb(208, 224, 240)',
  );
  expect(getComputedStyle(paintedPart('package', 'label')).color).toBe('rgb(20, 40, 60)');
});

it('S17 keeps selection and keyboard focus visible in forced colors', async (context) => {
  mount();
  await focusItem('source');
  fixture.style.backgroundColor = 'rgb(1, 2, 3)';
  await browser.emulateForcedColors('active');
  try {
    const applies = () =>
      matchMedia('(forced-colors: active)').matches &&
      getComputedStyle(fixture).backgroundColor !== 'rgb(1, 2, 3)';
    if (navigator.userAgent.includes('Chrome/')) {
      await expect.poll(applies).toBe(true);
    } else if (!applies()) {
      markBrowserNotApplicable(context, 'forced-palette');
    }
    await userEvent.keyboard('{ArrowDown}');

    await expectRowFocus('dialog');
    const selected = getComputedStyle(paintedPart('dialog', 'row'));
    const unselected = getComputedStyle(paintedPart('styles', 'row'));
    expect(selected.backgroundColor).not.toBe(unselected.backgroundColor);
    expect(getComputedStyle(paintedPart('dialog', 'label')).color).not.toBe(
      selected.backgroundColor,
    );
    expect(selected.outlineStyle).not.toBe('none');
    expect(parseFloat(selected.outlineWidth)).toBeGreaterThan(0);
    expect(selected.outlineColor).not.toBe(selected.backgroundColor);
  } finally {
    await browser.emulateForcedColors(null);
  }
});

it('S18 expands instantly under reduced motion', async () => {
  mount();
  await focusItem('tokens');
  const disclosure = paintedPart('tokens', 'disclosure');
  const glyph = disclosure.querySelector('ki-icon');
  if (!glyph) throw new Error('Missing disclosure glyph');
  await browser.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    const closed = [getComputedStyle(glyph).transform, getComputedStyle(glyph).rotate];

    await userEvent.keyboard('{ArrowRight}');

    await expect.element(item('preview')).toBeVisible();
    expect([getComputedStyle(glyph).transform, getComputedStyle(glyph).rotate]).not.toEqual(closed);
    expect(disclosure.getAnimations({ subtree: true })).toHaveLength(0);
    expect(getComputedStyle(glyph).transitionDuration).toBe('0s');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S20 double-clicking a tree branch label toggles twice without selecting text', async () => {
  const tree = mount(
    '<ki-tree-item id="files-branch"><span>Source files</span><ki-tree-item>Dialog</ki-tree-item></ki-tree-item>',
    'selection="none"',
  );
  await expectRowState('files-branch', 'aria-expanded', 'false');
  const states = itemEvents(tree);
  const label = page.getByText('Source files', { exact: true }).element();
  await doubleClickText(label);
  await expectRowState('files-branch', 'aria-expanded', 'false');
  expect(states.map(({ type }) => type)).toEqual(['ki-expand', 'ki-collapse']);
  expectNoTextSelection(item('files-branch'));
});

it('S21 dragging across a tree label still selects its text', async () => {
  mount('<ki-tree-item id="files-leaf"><span>Review source files</span></ki-tree-item>');
  await expectRowState('files-leaf', 'role', 'treeitem');
  const label = page.getByText('Review source files', { exact: true }).element();
  await expectDragSelectsText(item('files-leaf'), label, 'source');
});

it('S22 spaces adjacent visible rows alike at every nesting depth', async () => {
  const tree = mount(`
    <ki-tree-item id="root" expanded>Source
      <ki-tree-item id="child-a">Dialog</ki-tree-item>
      <ki-tree-item hidden>Hidden</ki-tree-item>
      <ki-tree-item id="child-b">Styles</ki-tree-item>
    </ki-tree-item>
    <ki-tree-item id="closed">Archive<ki-tree-item>Invisible</ki-tree-item></ki-tree-item>
    <ki-tree-item id="empty" expanded>Empty<ki-tree-item hidden>Hidden</ki-tree-item></ki-tree-item>
    <ki-tree-item id="last">Package</ki-tree-item>`);
  await expectRowState('last', 'role', 'treeitem');
  const rows = ['root', 'child-a', 'child-b', 'closed', 'empty', 'last'].map((id) =>
    paintedPart(id, 'row'),
  );
  const gaps = () => {
    const bounds = rows.map((row) => row.getBoundingClientRect());
    return bounds.flatMap((row, i) => {
      const previous = bounds[i - 1];
      return previous ? [row.top - previous.bottom] : [];
    });
  };
  await browser.emulateReducedMotion('reduce');
  try {
    expect(gaps()).toEqual([2, 2, 2, 2, 2]);
    tree.style.setProperty('--ki-tree-row-gap', '8px');
    expect(gaps()).toEqual([8, 8, 8, 8, 8]);
  } finally {
    tree.style.removeProperty('--ki-tree-row-gap');
    await browser.emulateReducedMotion(null);
  }
});

it.each(['ltr', 'rtl'])('S23 matches the checkbox-to-label gap in %s', async (dir) => {
  const tree = mount(
    '<ki-tree-item id="checked-row" selected>Dialog</ki-tree-item>',
    `dir="${dir}" selection="multiple"`,
  );
  const checkbox = document.createElement('ki-checkbox');
  checkbox.dir = dir;
  checkbox.textContent = 'Dialog';
  fixture.append(checkbox);
  await expectRowState('checked-row', 'aria-checked', 'true');
  const control = () => checkbox.shadowRoot?.querySelector('[part="control"]');
  const label = () => checkbox.shadowRoot?.querySelector('[part="label"]');
  await expect.poll(control).toBeInstanceOf(HTMLElement);
  const paintedBox = paintedPart('checked-row', 'checkbox').querySelector('.box');
  const gap = (box: Element | null | undefined, text: Element | null | undefined) => {
    if (!box || !text) throw new Error('Missing checkbox or label');
    const a = box.getBoundingClientRect();
    const b = text.getBoundingClientRect();
    return dir === 'rtl' ? a.left - b.right : b.left - a.right;
  };
  const labelGap = () => gap(paintedBox, paintedPart('checked-row', 'label'));
  expect(labelGap()).toBeCloseTo(gap(control(), label()));

  await browser.emulateReducedMotion('reduce');
  try {
    tree.style.setProperty('--ki-tree-item-checkbox-gap', '20px');
    expect(labelGap()).toBeCloseTo(20);
  } finally {
    tree.style.removeProperty('--ki-tree-item-checkbox-gap');
    await browser.emulateReducedMotion(null);
  }
});

it('S29 uses the onmars card surface', async () => {
  fixture.innerHTML = '<ki-tree label="Files"><ki-tree-item>Source</ki-tree-item></ki-tree>';
  const host = fixture.querySelector('ki-tree');
  await expect.poll(() => host?.shadowRoot?.querySelector('[part="base"]')).toBeTruthy();
  expectCardSurface(required(host?.shadowRoot?.querySelector('[part="base"]')));
});

it.each(['true', 'mixed', 'false'])('S47 draws a %s box as ki-checkbox does', async (state) => {
  await browser.emulateReducedMotion('reduce');
  try {
    const children =
      state === 'mixed'
        ? '<ki-tree-item id="one" selected>One</ki-tree-item><ki-tree-item id="two">Two</ki-tree-item>'
        : '';
    mount(
      `<ki-tree-item id="row" expanded ${state === 'true' ? 'selected' : ''}>Row${children}</ki-tree-item>`,
      'selection="multiple"',
    );
    const checkbox = document.createElement('ki-checkbox');
    checkbox.checked = state === 'true';
    checkbox.indeterminate = state === 'mixed';
    checkbox.textContent = 'Row';
    fixture.append(checkbox);
    await expectRowState('row', 'aria-checked', state);
    const paint = (element: Element | null | undefined) => {
      if (!element) return null;
      const style = getComputedStyle(element);
      // A clear border shows the fill behind it.
      const clear = /^rgba\(.*, 0\)$/.test(style.borderTopColor);
      return [style.backgroundColor, clear ? style.backgroundColor : style.borderTopColor];
    };
    const control = () => checkbox.shadowRoot?.querySelector('[part="control"]');
    await expect.poll(control).toBeInstanceOf(HTMLElement);
    const box = () => paintedPart('row', 'checkbox').querySelector('.box');
    await expect.poll(() => paint(box())).toEqual(paint(control()));
    // The mark is centred, inside the edges of its box.
    const mark = box()?.querySelector(state === 'mixed' ? '.mixed' : '.checked');
    if (state === 'false' || !mark) return;
    const outer = required(box()).getBoundingClientRect();
    const inner = mark.getBoundingClientRect();
    expect(inner.width).toBeLessThan(outer.width);
    expect(inner.left - outer.left).toBeCloseTo(outer.right - inner.right, 1);
    expect(inner.top - outer.top).toBeCloseTo(outer.bottom - inner.bottom, 1);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});
