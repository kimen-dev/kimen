// @spec:206-ki-artifact
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-artifact.js';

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

function mount(props: Partial<HTMLKiArtifactElement> = {}): HTMLKiArtifactElement {
  const element = document.createElement('ki-artifact');
  Object.assign(element, props);
  fixture.append(element);
  return element;
}

it('S4 restyles the frame through an authored token', async () => {
  const element = mount({ heading: 'Landing page' });
  const browser = commands as unknown as {
    emulateReducedMotion(value: 'reduce' | null): Promise<void>;
  };
  await browser.emulateReducedMotion('reduce');
  try {
    element.style.setProperty('--ki-artifact-bg', 'rgb(226, 238, 242)');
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

it('S1 switches from preview to numbered source', async () => {
  const artifact = mount({ heading: 'Landing page', kind: 'html', srcdoc: '<h1>Launch</h1>' });
  await page.getByRole('radio', { name: 'Code' }).click();
  await expect
    .element(page.getByRole('region', { name: 'html' }))
    .toHaveTextContent('<h1>Launch</h1>');
  expect(artifact.shadowRoot?.querySelector('ki-code-block')?.lineNumbers).toBe(true);
});

it('S2 switches revisions by keyboard and announces the new version', async () => {
  const artifact = mount({ heading: 'Landing page', version: 3, versions: 3 });
  const change = vi.fn<(event: Event) => void>();
  artifact.addEventListener('ki-version-change', change);
  const previous = page.getByRole('button', { name: 'Previous version' });
  await expect.element(previous).toBeVisible();
  (previous.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(page.getByRole('status')).toHaveTextContent('Version 2 of 3');
  expect((change.mock.calls[0]?.[0] as CustomEvent<unknown> | undefined)?.detail).toMatchObject({
    version: 2,
  });
});

it('S3 labels the region and sandboxed preview and passes axe', async () => {
  const artifact = mount({ heading: 'Landing page', src: 'https://example.invalid/preview' });
  await expect.element(page.getByRole('region', { name: 'Landing page' })).toBeVisible();
  const frame = artifact.shadowRoot?.querySelector('iframe');
  expect(frame?.title).toBe('Preview · Landing page');
  expect(frame?.getAttribute('sandbox')).toBe('');
  await expectAccessible(fixture);
});

it('S5 reports download and open actions for the current version', async () => {
  const artifact = mount({ heading: 'Landing page', kind: 'html', version: 3, versions: 3 });
  const action = vi.fn<(event: Event) => void>();
  artifact.addEventListener('ki-download', action);
  artifact.addEventListener('ki-open', action);
  await page.getByRole('button', { name: 'Download' }).click();
  await page.getByRole('button', { name: 'Open in a panel' }).click();
  expect(
    action.mock.calls.map(([event]) => [event.type, (event as CustomEvent<unknown>).detail]),
  ).toEqual([
    ['ki-download', { heading: 'Landing page', kind: 'html', version: 3 }],
    ['ki-open', { heading: 'Landing page', kind: 'html', version: 3 }],
  ]);
});

it('S6 displays source as literal text and rejects script URLs', async () => {
  const artifact = mount({ srcdoc: '<img src=x>', src: 'javascript:void(0)' });
  await expect
    .element(page.getByRole('region', { name: 'Preview' }))
    .toHaveTextContent('<img src=x>');
  expect(artifact.shadowRoot?.querySelector('iframe, img')).toBeNull();
});
