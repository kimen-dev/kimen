import { expectCardSurface } from '../../../browser-tests/design-rules';
// @spec:204-ki-diff
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { contrast, over, parseColor, surfaceOf } from '../../../browser-tests/modes';
import { defineCustomElement } from '../../../dist/components/ki-diff.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(props: Partial<HTMLKiDiffElement> = {}): HTMLKiDiffElement {
  const element = document.createElement('ki-diff');
  Object.assign(element, props);
  fixture.append(element);
  return element;
}

it('S4 restyles the frame through an authored token', async () => {
  const element = mount({ old: 'before', new: 'after' });
  const browser = commands as unknown as {
    emulateReducedMotion(value: 'reduce' | null): Promise<void>;
  };
  await browser.emulateReducedMotion('reduce');
  try {
    element.style.setProperty('--ki-diff-bg', 'rgb(226, 238, 242)');
    await expect
      .poll(() => {
        const frame = element.shadowRoot?.querySelector('[part="frame"]');
        return frame && getComputedStyle(frame).backgroundColor;
      })
      .toBe('rgb(226, 238, 242)');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

const change = { old: 'start\nold\nend', new: 'start\nnew\nend', filename: 'palette.ts' };

it('clips a final added row inside the frame when the footer is absent', async () => {
  const element = mount({ old: 'before', new: 'after' });
  element.style.backgroundColor = 'rgb(0, 255, 0)';
  element.style.setProperty('--ki-diff-added-success-bg', 'rgb(255, 0, 255)');
  await expect.element(page.getByRole('table')).toBeVisible();
  const frame = element.shadowRoot?.querySelector<HTMLElement>('[part="frame"]');
  if (!frame) throw new Error('Missing diff frame');
  // WebKit can hit-test the table even where the rounded frame clips its paint.
  const image = new Image();
  image.src = `data:image/png;base64,${await page.screenshot({ element: frame, save: false })}`;
  await image.decode();
  const canvas = document.createElement('canvas');
  canvas.width = image.naturalWidth;
  canvas.height = image.naturalHeight;
  const context = canvas.getContext('2d');
  if (!context) throw new Error('Unable to sample diff frame paint');
  context.drawImage(image, 0, 0);
  const scale = canvas.width / frame.getBoundingClientRect().width;
  const inset = Number.parseFloat(getComputedStyle(frame).borderBlockEndWidth) + 1;
  for (const [x, sign] of [
    [0, 1],
    [canvas.width, -1],
  ] as const) {
    const sample = (offset: number) =>
      Array.from(
        context.getImageData(
          x + sign * Math.round(offset * scale),
          canvas.height - Math.round(offset * scale),
          1,
          1,
        ).data,
      );
    expect(sample(inset + 8)).toEqual([255, 0, 255, 255]);
    expect(sample(inset)).toEqual([0, 255, 0, 255]);
  }
});

it('S1 gives both replacement rows signs and old or new line numbers', async () => {
  mount(change);
  const body = page.getByRole('table').getByRole('rowgroup').last();
  const rows = body.getByRole('row');
  await expect.element(rows.nth(1).getByRole('cell').nth(3)).toHaveTextContent('old');
  const removed = rows.nth(1).getByRole('cell');
  await expect.element(removed.nth(0)).toHaveTextContent('2');
  await expect.element(removed.nth(1)).toBeEmptyDOMElement();
  expect(removed.nth(2).element().querySelector('[aria-hidden]')?.textContent).toBe('-');

  const added = rows.nth(2).getByRole('cell');
  await expect.element(added.nth(0)).toBeEmptyDOMElement();
  await expect.element(added.nth(1)).toHaveTextContent('2');
  expect(added.nth(2).element().querySelector('[aria-hidden]')?.textContent).toBe('+');
  await expect.element(added.nth(3)).toHaveTextContent('new');
});

it('S2 switches to aligned split rows with the keyboard', async () => {
  mount(change);
  const unified = page.getByRole('radio', { name: 'Unified' });
  await expect.element(unified).toBeVisible();
  (unified.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect
    .element(page.getByRole('radio', { name: 'Split' }))
    .toHaveAttribute('aria-checked', 'true');
  await expect.element(page.getByRole('row', { name: /Removed.*old.*Added.*new/u })).toBeVisible();
});

it('S3 names the table and exposes the change labels with axe', async () => {
  mount({ ...change, actions: true });
  await expect.element(page.getByRole('table', { name: /palette\.ts/u })).toBeVisible();
  await expect.element(page.getByRole('cell', { name: 'Removed' })).toBeVisible();
  await expect.element(page.getByRole('cell', { name: 'Added' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S5 reveals and folds unchanged context', async () => {
  const unchanged = Array.from({ length: 12 }, (_, index) => `Context ${String(index)}`).join('\n');
  mount({ old: `before\n${unchanged}\nafter`, new: `start\n${unchanged}\nend` });
  const middle = page.getByText('Context 5', { exact: true });
  await expect.element(middle).not.toBeInTheDocument();
  await page.getByRole('button', { name: /Show unchanged lines/u }).click();
  await expect.element(middle).toBeVisible();
  await page.getByRole('button', { name: /Hide unchanged lines/u }).click();
  await expect.element(middle).not.toBeInTheDocument();
});

it('S6 reports an acceptance for the named file', async () => {
  const diff = mount({ ...change, actions: true });
  const accept = vi.fn<(event: Event) => void>();
  diff.addEventListener('ki-accept', accept);
  await page.getByRole('button', { name: 'Accept palette.ts' }).click();
  expect((accept.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toEqual({
    filename: 'palette.ts',
  });
});

it('S7 treats changed markup as literal text', async () => {
  const diff = mount({ patch: '@@ -0,0 +7 @@\n+<img>' });
  await expect.element(page.getByRole('cell', { name: '<img>' })).toBeVisible();
  expect(diff.shadowRoot?.querySelector('img')).toBeNull();
});

it('S8 caps mounted rows, pages forward and retains unchanged interior lines', async () => {
  const interior = Array.from({ length: 1000 }, (_, index) => `same ${String(index)}`).join('\n');
  const diff = mount({ old: `before\n${interior}\nold`, new: `after\n${interior}\nnew` });
  const count = () => diff.shadowRoot?.querySelectorAll('tbody tr').length ?? 0;
  const firstSource = () => diff.shadowRoot?.querySelector('tbody .source')?.textContent;
  await expect.element(page.getByRole('cell', { name: 'same 0' })).toBeVisible();
  await page.getByRole('button', { name: /Show unchanged lines/u }).click();
  await expect.element(page.getByRole('button', { name: /Hide unchanged lines/u })).toBeVisible();
  const more = page.getByRole('button', { name: 'Show more' });
  await expect.element(more).toBeVisible();
  expect(count()).toBeLessThan(250);
  for (let pages = 1; pages < 12 && more.query(); pages += 1) {
    const previousFirst = firstSource();
    await more.click();
    await expect.poll(firstSource).not.toBe(previousFirst);
    expect(count()).toBeLessThan(250);
  }
  await expect.element(more).not.toBeInTheDocument();
  await expect.element(page.getByRole('cell', { name: 'same 999' })).toBeVisible();
  await expect.element(page.getByRole('cell', { name: 'new' })).toBeVisible();
});

it('S9 shows unresolved ranges without accepting them', async () => {
  const diff = mount({
    old: ['same', ...Array<string>(1100).fill('old'), 'end'].join('\n'),
    new: ['same', ...Array<string>(1100).fill('new'), 'end'].join('\n'),
    actions: true,
  });
  const accepted = vi.fn();
  diff.addEventListener('ki-accept', accepted);
  await expect.element(page.getByText(/Unresolved lines.*2–1101/u)).toBeVisible();
  const accept = page.getByRole('button', { name: 'Accept' });
  await expect.element(accept).toBeDisabled();
  (accept.element() as HTMLElement).click();
  expect(accepted).not.toHaveBeenCalled();
});

it.each(['@@ -1,2 +1,2 @@\n a\n b\n@@ -2 +3 @@\n-c\n+d', '@@ -1,2 +1,2 @@\n a'])(
  'S10 rejects invalid patches even with actions enabled (%s)',
  async (patch) => {
    const diff = mount({ patch, actions: true });
    const accepted = vi.fn();
    diff.addEventListener('ki-accept', accepted);
    await expect.element(page.getByText('Invalid unified patch')).toBeVisible();
    const accept = page.getByRole('button', { name: 'Accept' });
    await expect.element(accept).toBeDisabled();
    (accept.element() as HTMLElement).click();
    expect(accepted).not.toHaveBeenCalled();
    await expect.element(page.getByRole('button', { name: 'Reject' })).toBeEnabled();
  },
);

it.each(['light', 'dark'])(
  'paints the split separator at 3:1 in more-contrast %s',
  async (scheme) => {
    const diff = mount({ ...change, layout: 'split' });
    const root = document.documentElement;
    const settings = { 'data-ki-contrast': 'more', 'data-ki-color-scheme': scheme };
    const saved = Object.keys(settings).map((name) => [name, root.getAttribute(name)] as const);
    const browser = commands as unknown as {
      emulateReducedMotion(value: 'reduce' | null): Promise<void>;
    };
    await browser.emulateReducedMotion('reduce');
    try {
      for (const [name, value] of Object.entries(settings)) root.setAttribute(name, value);
      await expect.element(page.getByRole('cell', { name: 'start' }).first()).toBeVisible();
      const edge = diff.shadowRoot?.querySelector('tbody tr:first-child .split-edge');
      if (!edge) throw new Error('Missing split separator');
      const fill = surfaceOf(edge);
      const color = parseColor(getComputedStyle(edge).borderInlineStartColor);
      expect(contrast(over(color, fill), fill)).toBeGreaterThanOrEqual(3);
    } finally {
      for (const [name, value] of saved) {
        if (value === null) root.removeAttribute(name);
        else root.setAttribute(name, value);
      }
      await browser.emulateReducedMotion(null);
    }
  },
);

it.each(['unified', 'split'] as const)(
  'S11: %s gutters stay compact as the code table grows',
  async (layout) => {
    const diff = mount({ ...change, layout });
    diff.style.inlineSize = '480px';

    const table = page.getByRole('table');
    await expect.element(table).toBeVisible();
    const cells = table.element().querySelectorAll('tbody tr:first-child > td.number');
    const gutters = () => Array.from(cells, (cell) => cell.getBoundingClientRect().width);
    const digitWidths = Array.from(cells, (cell) => {
      const digits = document.createRange();
      digits.selectNodeContents(cell);
      const style = getComputedStyle(cell);
      return (
        digits.getBoundingClientRect().width +
        Number.parseFloat(style.paddingInlineStart) +
        Number.parseFloat(style.paddingInlineEnd)
      );
    });
    const narrowWidth = table.element().getBoundingClientRect().width;
    const narrow = gutters();
    expect(narrow).toHaveLength(2);

    diff.style.inlineSize = '900px';
    const wideWidth = table.element().getBoundingClientRect().width;
    const wide = gutters();
    expect(wideWidth - narrowWidth).toBeGreaterThan(100);
    const measurements = JSON.stringify({
      layout,
      narrowWidth,
      wideWidth,
      narrow,
      wide,
      digitWidths,
    });
    expect(wide, measurements).toEqual(narrow);
    wide.forEach((gutter, index) => {
      // The split divider takes one pixel. Table and text range boxes can
      // independently round to 1/60 or 1/64 of a CSS pixel.
      expect(gutter - (digitWidths[index] ?? 0), measurements).toBeLessThanOrEqual(1 + 1 / 32);
    });
  },
);

it('paints a flat onmars card surface', async () => {
  mount();
  const surface = () =>
    fixture.querySelector('ki-diff')?.shadowRoot?.querySelector('[part="frame"]');
  await expect.poll(surface).toBeTruthy();
  const part = surface();
  if (!part) throw new Error('Missing card surface');
  expectCardSurface(part);
});
