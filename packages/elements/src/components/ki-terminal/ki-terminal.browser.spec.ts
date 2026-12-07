import { expectCardSurface } from '../../../browser-tests/design-rules';
// @spec:205-ki-terminal
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, type Mock, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-terminal.js';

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

function mount(props: Partial<HTMLKiTerminalElement> = {}): HTMLKiTerminalElement {
  const element = document.createElement('ki-terminal');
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
  const element = mount({ command: 'npm run build' });
  const browser = commands as unknown as {
    emulateReducedMotion(value: 'reduce' | null): Promise<void>;
  };
  await browser.emulateReducedMotion('reduce');
  try {
    element.style.setProperty('--ki-terminal-bg', 'rgb(226, 238, 242)');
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

it('S1 updates a running transcript as lines arrive', async () => {
  const terminal = mount({ command: 'npm run build', lines: ['starting'] });
  const output = page.getByRole('region', { name: 'Output' });
  await expect.element(output).toHaveTextContent('starting');
  terminal.lines = ['starting', 'compiled'];
  await expect.poll(() => output.element().textContent).toBe('starting\ncompiled');
});

it('S2 reaches the named scroll region from the copy control', async () => {
  mount({ command: 'npm run build', lines: Array(200).fill('compiling') });
  const copy = page.getByRole('button', { name: 'Copy command' });
  await expect.element(copy).toBeVisible();
  (copy.element() as HTMLElement).focus();
  await userEvent.keyboard('{Tab}');
  const output = page.getByRole('region', { name: 'Output' });
  await expect.poll(() => output.query()?.matches(':focus')).toBe(true);
});

it('S3 reports the exit in a polite status and passes axe', async () => {
  const terminal = mount({ command: 'npm run build' });
  await expect.element(page.getByText('Running', { exact: true })).toBeVisible();
  const status = page.getByRole('status').filter({ hasText: 'Running' }).element();
  expect(status.getAttribute('aria-atomic')).toBe('true');
  terminal.status = 'error';
  terminal.exitCode = 1;
  await expect.poll(() => status.textContent).toBe('Failed · Exit 1');
  expect(
    page.getByRole('region', { name: 'Output' }).element().getAttribute('aria-live'),
  ).toBeNull();
  await expectAccessible(fixture);
});

it('S5 copies the command instead of the transcript', async () => {
  mount({ command: 'npm run build', lines: ['compiling'] });
  await withClipboard(async (writeText) => {
    await page.getByRole('button', { name: 'Copy command' }).click();
    await expect.poll(() => writeText.mock.calls[0]?.[0]).toBe('npm run build');
  });
});

it('S6 paints ANSI text and displays markup literally', async () => {
  const terminal = mount({ lines: ['\x1b[31m<img>\x1b[0m plain'] });
  const colored = page.getByText('<img>', { exact: true });
  await expect.element(colored).toBeVisible();
  expect(getComputedStyle(colored.element()).color).not.toBe(
    getComputedStyle(page.getByRole('region', { name: 'Output' }).element()).color,
  );
  expect(terminal.shadowRoot?.querySelector('img')).toBeNull();
});

it('paints a flat onmars card surface', async () => {
  mount();
  const surface = () =>
    fixture.querySelector('ki-terminal')?.shadowRoot?.querySelector('[part="frame"]');
  await expect.poll(surface).toBeTruthy();
  const part = surface();
  if (!part) throw new Error('Missing card surface');
  expectCardSurface(part);
});
