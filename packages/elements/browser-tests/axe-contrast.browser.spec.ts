// @spec:291-html-doc-examples
import tokensCss from '@kimen/tokens/css?raw';
import axe from 'axe-core';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineTooltip } from '../dist/components/ki-tooltip.js';
import { parkPointer } from './axe';
import { auditAccessibility } from './axe-audit';

const fixture = document.createElement('main');
const style = document.createElement('style');

beforeAll(() => {
  defineButton();
  defineTooltip();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(() => {
  vi.restoreAllMocks();
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

// Reproduce axe's incomplete check while measuring the real controls and styles.
function reportContrast(element: HTMLElement, messageKey: string, related: HTMLElement[] = []) {
  const runner: { run: () => Promise<Pick<axe.AxeResults, 'violations' | 'incomplete'>> } = axe;
  vi.spyOn(runner, 'run').mockResolvedValue({
    violations: [],
    incomplete: [
      {
        id: 'color-contrast',
        description: '',
        help: '',
        helpUrl: '',
        tags: [],
        nodes: [
          {
            element,
            html: element.outerHTML,
            target: ['button'],
            any: [
              {
                id: 'color-contrast',
                impact: 'serious',
                message: messageKey,
                data: { messageKey },
                relatedNodes: related.map((node) => ({
                  element: node,
                  html: node.outerHTML,
                  target: [node.localName],
                })),
              },
            ],
            all: [],
            none: [],
          },
        ],
      },
    ],
  });
}

it('S3: rejects a secondary danger hover wash that matches the text paint', async () => {
  fixture.innerHTML = '<ki-button variant="secondary" tone="danger">Delete project</ki-button>';
  const host = fixture.querySelector('ki-button');
  await userEvent.hover(page.getByRole('button', { name: 'Delete project' }));
  const button = host?.shadowRoot?.querySelector('button');
  if (!button) throw new Error('Missing button control');
  reportContrast(button, 'bgGradient');

  button.style.backgroundImage = 'linear-gradient(transparent, transparent)';
  expect((await auditAccessibility(fixture)).untriaged).toEqual([]);

  const foreground = getComputedStyle(button).color;
  button.style.backgroundImage = `linear-gradient(${foreground}, ${foreground})`;
  expect((await auditAccessibility(fixture)).untriaged).toEqual([
    { key: 'color-contrast/bgGradient', target: 'button', allowed: false },
  ]);
});

it.each([
  ['Display-P3', 'color(display-p3 0 0 0)', 'color(display-p3 .9 .9 .9)'],
  ['Oklab', 'oklab(0 0 0)', 'oklab(.9 0 0)'],
  ['Oklch', 'oklch(0 0 0)', 'oklch(.9 0 0)'],
  ['sRGB', 'color(srgb 0 0 0)', 'color(srgb 1 1 1)'],
] as const)(
  'S3: measures %s hover stops before excusing the finding',
  async (_space, black, white) => {
    fixture.innerHTML = '<ki-button>Save draft</ki-button>';
    await userEvent.hover(page.getByRole('button', { name: 'Save draft' }));
    const button = fixture.querySelector('ki-button')?.shadowRoot?.querySelector('button');
    if (!button) throw new Error('Missing button control');
    button.style.color = 'black';
    button.style.backgroundColor = 'white';
    reportContrast(button, 'bgGradient');

    button.style.backgroundImage = `linear-gradient(${white}, ${white})`;
    expect(getComputedStyle(button).backgroundImage).toContain('linear-gradient');
    expect((await auditAccessibility(fixture)).untriaged).toEqual([]);

    button.style.backgroundImage = `linear-gradient(${black}, ${black})`;
    expect((await auditAccessibility(fixture)).untriaged).toEqual([
      { key: 'color-contrast/bgGradient', target: 'button', allowed: false },
    ]);
  },
);

it('S3: leaves an unsupported gradient colour unresolved', async () => {
  fixture.innerHTML = '<ki-button>Save draft</ki-button>';
  await userEvent.hover(page.getByRole('button', { name: 'Save draft' }));
  const button = fixture.querySelector('ki-button')?.shadowRoot?.querySelector('button');
  if (!button) throw new Error('Missing button control');
  button.style.color = 'black';
  button.style.backgroundColor = 'white';
  button.style.backgroundImage = 'linear-gradient(color(rec2020 0 0 0), color(rec2020 0 0 0))';
  expect(getComputedStyle(button).backgroundImage).toContain('color(rec2020');
  reportContrast(button, 'bgGradient');

  expect((await auditAccessibility(fixture)).untriaged).toEqual([
    { key: 'color-contrast/bgGradient', target: 'button', allowed: false },
  ]);
});

it('S3: measures the tooltip trigger when axe reports another element', async () => {
  await parkPointer();
  fixture.innerHTML = `<ki-tooltip label="Saves a draft">
    <button type="button" style="background: white; color: white">Save draft</button>
  </ki-tooltip><div>Other paint</div>`;
  const tooltip = fixture.querySelector('ki-tooltip');
  const button = tooltip?.querySelector('button');
  const other = fixture.querySelector('div');
  await expect
    .poll(() => {
      const bubble = tooltip?.shadowRoot?.querySelector('[part="tooltip"]');
      return bubble && getComputedStyle(bubble).visibility;
    })
    .toBe('hidden');
  if (!button || !other) throw new Error('Missing tooltip test controls');
  reportContrast(button, 'bgOverlap', [other]);

  expect((await auditAccessibility(fixture)).untriaged).toEqual([
    { key: 'color-contrast/bgOverlap', target: 'button', allowed: false },
  ]);

  button.style.color = 'black';
  reportContrast(button, 'bgOverlap');
  expect((await auditAccessibility(fixture)).untriaged).toEqual([]);
});

it('S3: reports a real axe overlap when a sibling paints over tooltip trigger text', async () => {
  await parkPointer();
  fixture.innerHTML = `<div style="position: relative; display: inline-block">
    <ki-tooltip label="Saves a draft">
      <button type="button" style="background: white; color: black">Save draft</button>
    </ki-tooltip>
    <div data-cover style="position: absolute; inset: 0; z-index: 1; background: black; opacity: .95"></div>
  </div>`;
  const tooltip = fixture.querySelector('ki-tooltip');
  const trigger = tooltip?.querySelector('button');
  const cover = fixture.querySelector<HTMLElement>('[data-cover]');
  await expect
    .poll(() => {
      const bubble = tooltip?.shadowRoot?.querySelector('[part="tooltip"]');
      return bubble && getComputedStyle(bubble).visibility;
    })
    .toBe('hidden');
  if (!trigger || !cover) throw new Error('Missing tooltip overlap fixture');

  const { incomplete } = await axe.run(fixture, { runOnly: ['color-contrast'], elementRef: true });
  const overlap = incomplete
    .find(({ id }) => id === 'color-contrast')
    ?.nodes.find(({ element }) => element === trigger)
    ?.any.find(
      ({ data }) => (data as { messageKey?: string } | undefined)?.messageKey === 'bgOverlap',
    );
  expect(overlap).toBeDefined();
  expect(overlap?.relatedNodes).toEqual([]);
  expect((await auditAccessibility(fixture)).untriaged).toEqual(
    expect.arrayContaining([
      expect.objectContaining({ key: 'color-contrast/bgOverlap', allowed: false }),
    ]),
  );

  cover.style.backgroundColor = 'transparent';
  expect((await auditAccessibility(fixture)).untriaged).toEqual([]);
});
