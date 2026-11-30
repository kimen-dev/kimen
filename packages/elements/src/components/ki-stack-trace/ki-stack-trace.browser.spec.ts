// @spec:230-ki-stack-trace
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectTokenPaint } from '../../../browser-tests/token-paint';
import { defineCustomElement } from '../../../dist/components/ki-stack-trace.js';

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
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const trace = document.createElement('ki-stack-trace');
  trace.trace = 'Error: broken\n    at run (src/run.ts:4:8)\n    at task (node:internal/task:2:1)';
  fixture.append(trace);
  return trace;
}

it('S1: displays the project frame and folds the runtime frame', async () => {
  mount();
  await expect.element(page.getByText(/src\/run.ts:4:8/)).toBeVisible();
  await expect.element(page.getByText(/node:internal/)).not.toBeInTheDocument();
});

it('S2: Enter exposes the folded frame', async () => {
  mount();
  const toggle = page.getByRole('button', { name: 'Show 1 internal frames' });
  await expect.element(toggle).toBeVisible();
  (toggle.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByText(/node:internal/)).toBeVisible();
  await expect
    .element(page.getByRole('button', { name: 'Hide internal frames' }))
    .toHaveAttribute('aria-expanded', 'true');
});

it('S3: names the frame list and copy button', async () => {
  mount();
  await expect.element(page.getByRole('list', { name: 'Stack trace' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Copy stack trace' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S4: links the permitted source and leaves an unsupported destination inert', async () => {
  const trace = mount();
  trace.trace += '\n    at other (src/other.ts:12:1)';
  trace.resolveFrameHref = (frame) =>
    frame.file === 'src/run.ts' ? '/source/run.ts#L4' : 'data:text/plain,blocked';
  await expect
    .element(page.getByRole('link', { name: 'src/run.ts:4:8' }))
    .toHaveAttribute('href', '/source/run.ts#L4');
  await expect.element(page.getByText(/src\/other.ts:12:1/)).toBeVisible();
  await expect.element(page.getByRole('link', { name: /other.ts/ })).not.toBeInTheDocument();
});

it('S5: repaints trace text from its foreground token', async () => {
  const trace = mount();
  await expect.element(page.getByRole('list', { name: 'Stack trace' })).toBeVisible();
  expectTokenPaint(trace, 'frames', '--ki-stack-trace-frame-fg', 'color');
});

it('copies the complete original input with internal frames still folded', async () => {
  const writeText = vi.fn<(text: string) => Promise<void>>().mockResolvedValue(undefined);
  vi.spyOn(navigator, 'clipboard', 'get').mockReturnValue({ writeText } as unknown as Clipboard);
  const trace = mount();
  await page.getByRole('button', { name: 'Copy stack trace' }).click();
  await expect.poll(() => writeText.mock.calls[0]?.[0]).toBe(trace.trace);
});
