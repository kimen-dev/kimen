// @spec:204-ki-diff
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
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

it('S1 gives both replacement rows signs and old or new line numbers', async () => {
  mount(change);
  const old = page.getByRole('row', { name: /2.*Removed.*old/u });
  const revised = page.getByRole('row', { name: /2.*Added.*new/u });
  await expect.element(old).toHaveTextContent('−');
  await expect.element(revised).toHaveTextContent('+');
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
