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

// Reproduce the incomplete axe check for a reported hover wash.
function reportGradient(element: HTMLElement) {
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
                message: 'Gradient background',
                data: { messageKey: 'bgGradient' },
                relatedNodes: [],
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

it('S3: reports a zero-size button wash without a reviewed entry', async () => {
  fixture.innerHTML = '<ki-button variant="secondary">Save draft</ki-button>';
  await userEvent.hover(page.getByRole('button', { name: 'Save draft' }));
  const button = fixture.querySelector('ki-button')?.shadowRoot?.querySelector('button');
  if (!button) throw new Error('Missing button control');
  button.style.color = 'black';
  button.style.backgroundColor = 'black';
  button.style.backgroundImage = 'linear-gradient(white, white)';
  button.style.backgroundSize = '0px 0px';
  reportGradient(button);

  expect((await auditAccessibility(fixture)).untriaged).toEqual([
    { key: 'color-contrast/bgGradient', target: ['button'], allowed: false },
  ]);
});

it('S3: reports a real axe overlap when a pointer-transparent sibling covers the trigger', async () => {
  await parkPointer();
  fixture.innerHTML = `<div style="position: relative; display: inline-block">
    <ki-tooltip label="Saves a draft">
      <button type="button" style="background: white; color: black">Save draft</button>
    </ki-tooltip>
    <div data-cover style="position: absolute; inset: 0; z-index: 1; background: black; opacity: .95; pointer-events: none"></div>
  </div>`;
  const tooltip = fixture.querySelector('ki-tooltip');
  const trigger = tooltip?.querySelector('button');
  await expect
    .poll(() => {
      const bubble = tooltip?.shadowRoot?.querySelector('[part="tooltip"]');
      return bubble && getComputedStyle(bubble).visibility;
    })
    .toBe('hidden');
  if (!trigger) throw new Error('Missing tooltip overlap fixture');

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
});
