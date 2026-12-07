import { expectCardSurface } from '../../../browser-tests/design-rules';
// @spec:202-ki-json-viewer
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, type Mock, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-json-viewer.js';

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

function mount(props: Partial<HTMLKiJsonViewerElement> = {}): HTMLKiJsonViewerElement {
  const element = document.createElement('ki-json-viewer');
  Object.assign(element, props);
  fixture.append(element);
  return element;
}

async function withClipboard(
  run: (writeText: Mock<(text: string) => Promise<void>>) => Promise<void>,
): Promise<void> {
  const descriptor = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
  try {
    await run(writeText);
  } finally {
    if (descriptor) Object.defineProperty(navigator, 'clipboard', descriptor);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
}

it('S4 restyles the frame through an authored token', async () => {
  const element = mount({ value: 'sample' });
  const browser = commands as unknown as {
    emulateReducedMotion(value: 'reduce' | null): Promise<void>;
  };
  await browser.emulateReducedMotion('reduce');
  try {
    element.style.setProperty('--ki-json-viewer-bg', 'rgb(226, 238, 242)');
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

it('S1 opens and closes an object with the pointer', async () => {
  mount({ value: { input: { priority: 2 } } });
  const button = page.getByRole('button', { name: 'input', exact: true });
  await button.click();
  await expect.element(page.getByText('2', { exact: true })).toBeVisible();
  await button.click();
  await expect.element(page.getByText('2', { exact: true })).not.toBeInTheDocument();
});

it('S2 opens a branch with Space', async () => {
  mount({ value: { input: { priority: 2 } } });
  const button = page.getByRole('button', { name: 'input', exact: true });
  await expect.element(button).toBeVisible();
  (button.element() as HTMLElement).focus();
  await userEvent.keyboard(' ');
  await expect.element(button).toHaveAttribute('aria-expanded', 'true');
});

it('S3 names a folded disclosure inside a list and passes axe', async () => {
  mount({ value: { input: { priority: 2 } }, label: 'Tool result' });
  await expect.element(page.getByRole('region', { name: 'Tool result' })).toBeVisible();
  const nested = page.getByRole('list').first().getByRole('listitem').first().getByRole('list');
  await expect
    .element(nested.getByRole('button', { name: 'input', exact: true }))
    .toHaveAttribute('aria-expanded', 'false');
  await expectAccessible(fixture);
});

it('S5 pages large arrays and long strings', async () => {
  const values = Array.from({ length: 120 }, (_, index) => `entry ${String(index)}`);
  const viewer = mount({ value: values, copyable: false });
  await expect.element(page.getByText('"entry 25"', { exact: true })).not.toBeInTheDocument();
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect.element(page.getByText('"entry 25"', { exact: true })).toBeVisible();
  viewer.value = 'x'.repeat(250) + ' ending';
  await expect.element(page.getByText(/^"x{20}/u)).toBeVisible();
  await page.getByRole('button', { name: 'Show more' }).click();
  await expect.element(page.getByText(/ending/)).toBeVisible();
});

it('S6 copies a JSON Pointer or a serialized value', async () => {
  mount({ value: { 'a/b~c': 'draft' } });
  await withClipboard(async (writeText) => {
    await page.getByRole('button', { name: 'Copy path /a~1b~0c' }).click();
    await expect.poll(() => writeText.mock.calls[0]?.[0]).toBe('/a~1b~0c');
    await page.getByRole('button', { name: 'Copy value /a~1b~0c' }).click();
    await expect.poll(() => writeText.mock.calls[1]?.[0]).toBe('"draft"');
  });
});

it('S7 reads a child JSON script and retains literal markup', async () => {
  const viewer = document.createElement('ki-json-viewer');
  const script = document.createElement('script');
  script.type = 'application/json';
  script.textContent = '{"literal":"<img>"}';
  viewer.append(script);
  fixture.append(viewer);
  await expect.element(page.getByText('"<img>"', { exact: true })).toBeVisible();
  expect(viewer.shadowRoot?.querySelector('img')).toBeNull();
});

it('names folded disclosures for empty and whitespace-only keys', async () => {
  mount({ value: { '': { count: 1 }, '  ': { count: 2 } } });
  const nested = page.getByRole('list').first().getByRole('listitem').first().getByRole('list');
  for (const name of ['""', '" "']) {
    await expect
      .element(nested.getByRole('button', { name, exact: true }))
      .toHaveAttribute('aria-expanded', 'false');
  }
  await expectAccessible(fixture);
});

it('S9 paints different glyphs for Copy path and Copy value', async () => {
  mount({ value: { status: 'draft' } });
  const path = page.getByRole('button', { name: 'Copy path /status' });
  const value = page.getByRole('button', { name: 'Copy value /status' });
  await expect.element(path).toBeVisible();
  await expect.element(value).toBeVisible();
  const geometry = (button: Element) =>
    button.querySelector('ki-icon')?.shadowRoot?.querySelector('svg')?.innerHTML;
  await expect.poll(() => geometry(path.element())).toBeTruthy();
  await expect.poll(() => geometry(value.element())).toBeTruthy();
  expect(geometry(path.element())).not.toBe(geometry(value.element()));
});

it('paints a flat onmars card surface', async () => {
  mount({ value: '{"ready":true}' });
  const surface = () =>
    fixture.querySelector('ki-json-viewer')?.shadowRoot?.querySelector('[part="frame"]');
  await expect.poll(surface).toBeTruthy();
  const part = surface();
  if (!part) throw new Error('Missing card surface');
  expectCardSurface(part);
});
