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
