// @spec:291-html-doc-examples
import tokensCss from '@kimen/tokens/css?raw';
import axe from 'axe-core';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineTooltip } from '../dist/components/ki-tooltip.js';
import { expectAccessible, parkPointer } from './axe';
import {
  exampleSvgTextMeasurements,
  sceneSvgTextMeasurements,
  verifiesHtmlTextContrast,
} from './contracts';
import { auditExampleAccessibility } from './doc-example-axe';
import { verifiesWorkflowPaint } from './workflow-paint';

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
function contrastFinding(element: HTMLElement, messageKey: string): axe.Result {
  return {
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
            relatedNodes: [],
          },
        ],
        all: [],
        none: [],
      },
    ],
  };
}

function reportGradient(element: HTMLElement) {
  const runner: { run: () => Promise<Pick<axe.AxeResults, 'violations' | 'incomplete'>> } = axe;
  vi.spyOn(runner, 'run').mockResolvedValue({
    violations: [],
    incomplete: [contrastFinding(element, 'bgGradient')],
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

  expect(await auditExampleAccessibility(fixture)).toEqual([
    'Unverified axe finding color-contrast/bgGradient on ["button"]',
  ]);
});

it('S3: rechecks an incomplete tooltip trigger with its hidden bubble removed from layout', async () => {
  fixture.innerHTML = `<ki-tooltip label="Saves a draft">
    <button type="button" style="background: white; color: black">Save draft</button>
  </ki-tooltip>`;
  const tooltip = fixture.querySelector('ki-tooltip');
  const button = fixture.querySelector('button');
  const getBubble = () => tooltip?.shadowRoot?.querySelector<HTMLElement>('[part="tooltip"]');
  await expect.poll(getBubble).toBeInstanceOf(HTMLElement);
  const bubble = getBubble();
  if (!bubble || !button) throw new Error('Missing tooltip overlap fixture');
  Object.assign(bubble.style, { position: 'absolute', display: 'block', inset: '0' });

  const scan = axe.run.bind(axe);
  const runner: {
    run: (
      context: Parameters<typeof axe.run>[0],
      options: axe.RunOptions,
    ) => Promise<axe.AxeResults>;
  } = axe;
  const run = vi.spyOn(runner, 'run').mockImplementation(async (context, options) => {
    const result = await scan(context, options);
    return getComputedStyle(bubble).display === 'none'
      ? result
      : { ...result, violations: [], incomplete: [contrastFinding(button, 'bgOverlap')] };
  });
  await expectAccessible(fixture, { keepPointer: true });
  expect(run).toHaveBeenCalledTimes(2);
  expect(bubble.style.display).toBe('block');
});

it.each(['plain button', 'tooltip trigger'])(
  'S3: reports a visible overlay on a %s',
  async (kind) => {
    await parkPointer();
    const button =
      '<button type="button" style="background: white; color: black">Save draft</button>';
    fixture.innerHTML = `<div style="position: relative; display: inline-block">
    ${kind === 'tooltip trigger' ? `<ki-tooltip label="Saves a draft">${button}</ki-tooltip>` : button}
    <div data-cover style="position: absolute; inset: 0; z-index: 1; background: black; opacity: .95; pointer-events: none"></div>
  </div>`;
    const tooltip = fixture.querySelector('ki-tooltip');
    const trigger = fixture.querySelector('button');
    if (tooltip) {
      await expect
        .poll(() => tooltip.shadowRoot?.querySelector('[part="tooltip"]')?.getClientRects().length)
        .toBe(0);
    }
    if (!trigger) throw new Error('Missing tooltip overlap fixture');

    const { incomplete } = await axe.run(fixture, {
      runOnly: ['color-contrast'],
      elementRef: true,
    });
    const node = incomplete
      .find(({ id }) => id === 'color-contrast')
      ?.nodes.find(({ element }) => element === trigger);
    const overlap = node?.any.find(
      ({ data }) => (data as { messageKey?: string } | undefined)?.messageKey === 'bgOverlap',
    );
    expect(overlap).toBeDefined();
    expect(overlap?.relatedNodes).toEqual([]);
    await expect(expectAccessible(fixture, { keepPointer: true })).rejects.toThrow(
      /Unverified axe findings: color-contrast\/bgOverlap/u,
    );
    expect(await auditExampleAccessibility(fixture)).toContain(
      `Unverified axe finding color-contrast/bgOverlap on ${JSON.stringify(node?.target)}`,
    );
  },
);

it('S3: measures unobscured slotted ink and rejects low contrast or pointer-transparent paint', () => {
  fixture.innerHTML = '<div><span>Review changes</span></div>';
  const host = fixture.firstElementChild;
  if (!host) throw new Error('Missing slotted contrast fixture');
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <div style="background:white;color:black;position:relative;display:inline-block">
      <a href="#review" style="color:inherit"><slot></slot>
        <span style="position:absolute;clip-path:inset(50%);color:white">Hidden help</span>
      </a>
      <div hidden style="position:absolute;inset:0;pointer-events:none;background:black"></div>
    </div>`;
  const link = shadow.querySelector('a');
  const cover = shadow.querySelector<HTMLElement>('[hidden]');
  if (!link || !cover) throw new Error('Missing link or contrast overlay');
  expect(verifiesHtmlTextContrast(link)).toBe(true);
  link.style.color = 'lightgray';
  expect(verifiesHtmlTextContrast(link)).toBe(false);
  link.style.color = 'black';
  cover.hidden = false;
  expect(verifiesHtmlTextContrast(link)).toBe(false);
  expect(cover.style.pointerEvents).toBe('none');
  // A sibling behind the ink can also change the effective background.
  link.style.position = 'relative';
  link.style.zIndex = '1';
  expect(verifiesHtmlTextContrast(link)).toBe(false);
});

it('S3: measures below-the-fold ink through a transparent layout box', () => {
  const before = window.scrollY;
  fixture.innerHTML = `
    <div style="background:white;color:black;position:relative;margin-block-start:120vh">
      <p>Workflow guidance</p>
      <div style="position:absolute;inset:0;pointer-events:none"></div>
    </div>`;
  const label = fixture.querySelector('p');
  const box = fixture.querySelector('div > div');
  if (!label || !(box instanceof HTMLElement)) throw new Error('Missing workflow paint fixture');
  expect(label.getBoundingClientRect().top).toBeGreaterThan(window.innerHeight);
  expect(verifiesHtmlTextContrast(label)).toBe(true);
  expect(window.scrollY).toBe(before);
  box.style.backgroundColor = 'black';
  expect(verifiesHtmlTextContrast(label)).toBe(false);
  expect(window.scrollY).toBe(before);
});

it('S3: measures Workflow ink over a patterned backdrop and rejects a covered word', async () => {
  fixture.innerHTML = `
    <ki-workflow style="display:block; position:relative; width:max-content; margin-block-start:120vh;
      background:repeating-linear-gradient(90deg, white 0 1px, #eee 1px 5px)">
      <p style="margin:0;color:black"><bdi>Review</bdi></p>
      <div hidden style="position:absolute;inset:0;pointer-events:none;background:black"></div>
    </ki-workflow>`;
  const label = fixture.querySelector('bdi');
  const cover = fixture.querySelector<HTMLElement>('[hidden]');
  if (!label || !cover) throw new Error('Missing workflow paint fixture');
  const before = window.scrollY;
  expect(await verifiesWorkflowPaint(label)).toBe(true);
  expect(window.scrollY).toBe(before);
  label.style.color = 'lightgray';
  expect(await verifiesWorkflowPaint(label)).toBe(false);
  label.style.color = 'black';
  cover.hidden = false;
  expect(await verifiesWorkflowPaint(label)).toBe(false);
});

it('S3: reviews the visible ink of a partially obscured documentation line', async () => {
  fixture.innerHTML = '<div style="background:white;color:black"><code>Example line</code></div>';
  const line = fixture.querySelector('code');
  if (!line) throw new Error('Missing documentation contrast fixture');
  const runner: { run: () => Promise<Pick<axe.AxeResults, 'violations' | 'incomplete'>> } = axe;
  vi.spyOn(runner, 'run').mockResolvedValue({
    violations: [],
    incomplete: [contrastFinding(line, 'elmPartiallyObscured')],
  });
  expect(await auditExampleAccessibility(fixture)).toEqual([]);
  line.style.color = 'lightgray';
  expect(await auditExampleAccessibility(fixture)).toContain(
    'Unverified axe finding color-contrast/elmPartiallyObscured on ["button"]',
  );
});

it('S3: measures large example text and leaves unsupported SVG paint unresolved', () => {
  fixture.innerHTML = `<svg width="160" height="60" style="background: white">
    <defs>
      <linearGradient id="black-fill">
        <stop stop-color="black"/><stop offset="1" stop-color="black"/>
      </linearGradient>
    </defs>
    <rect width="160" height="60" fill="black"/>
    <text x="20" y="34" fill="#666">Name</text>
  </svg>`;
  const stage = fixture.querySelector('svg');
  const label = stage?.querySelector('text');
  const fill = stage?.querySelector('rect');
  if (!stage || !label || !fill) throw new Error('Missing SVG contrast fixture');

  const measure = () => exampleSvgTextMeasurements(stage)(label);
  expect(measure().required).toBe(4.5);
  label.style.fontSize = '24px';
  const large = measure();
  expect(large.required).toBe(3);
  expect(large.ratio).toBeGreaterThan(3);
  expect(large.ratio).toBeLessThan(4.5);
  expect(sceneSvgTextMeasurements(stage)(label).required).toBe(4.5);

  label.style.fill = 'black';
  fill.setAttribute('fill', 'url(#black-fill)');
  expect(measure().ratio).toBe(1);
});

function mountExampleSvg(markup: string) {
  const container = document.createElement('div');
  const host = document.createElement('div');
  const shadow = host.attachShadow({ mode: 'open' });
  shadow.innerHTML = markup;
  container.append(host);
  fixture.append(container);
  const stage = shadow.querySelector('svg');
  const label = stage?.querySelector('text');
  if (!stage || !label) throw new Error('Missing SVG contrast fixture');
  return { container, host, stage, label };
}

it('S3: leaves a label under later SVG paint unresolved', () => {
  const { stage, label } = mountExampleSvg(`<svg width="160" height="60" style="background:white">
    <text x="20" y="34" fill="black">Name</text>
    <rect width="100" height="60" fill="white" opacity=".9"/>
  </svg>`);
  expect(exampleSvgTextMeasurements(stage)(label).ratio).toBe(1);
});

it.each(['visibility:hidden', 'display:none', 'opacity:0'])(
  'S3: measures a label when the later SVG element is hidden by %s',
  (style) => {
    const { stage, label } = mountExampleSvg(`<svg width="160" height="60" style="background:white">
      <text x="20" y="34" fill="black">Name</text>
      <rect width="100" height="60" fill="white" style="${style}"/>
    </svg>`);
    expect(exampleSvgTextMeasurements(stage)(label).ratio).toBe(21);
  },
);

it.each(['host', 'container'] as const)(
  'S3: leaves a label with opacity on its %s unresolved',
  (ancestor) => {
    const svg = mountExampleSvg(`<svg width="160" height="60" style="background:white">
      <text x="20" y="34" fill="black">Name</text>
    </svg>`);
    svg[ancestor].style.opacity = '.1';
    expect(exampleSvgTextMeasurements(svg.stage)(svg.label).ratio).toBe(1);
  },
);

it.each([
  ['before', 'Pale <tspan fill="black">Dark</tspan>'],
  ['after', '<tspan fill="black">Dark</tspan> Pale'],
])('S3: measures the direct text %s a passing tspan', (_position, mixedLabel) => {
  const { stage, label } = mountExampleSvg(`<svg width="160" height="60" style="background:white">
    <text x="20" y="34" fill="white">${mixedLabel}</text>
  </svg>`);
  expect(exampleSvgTextMeasurements(stage)(label).ratio).toBe(1);
});

it('S3: accepts a mixed SVG label whose visible runs all pass', () => {
  const { stage, label } = mountExampleSvg(`<svg width="160" height="60" style="background:white">
    <text x="20" y="34" fill="black">A <tspan>B</tspan> C<tspan display="none" fill="white">D</tspan></text>
  </svg>`);
  expect(exampleSvgTextMeasurements(stage)(label).ratio).toBe(21);
});

it('S3: leaves a mixed label with unmeasurable direct text unresolved', () => {
  const { stage, label } = mountExampleSvg(`<svg width="160" height="60" style="background:white">
    <defs>
      <linearGradient id="mixed-fill">
        <stop stop-color="black"/><stop offset="1" stop-color="white"/>
      </linearGradient>
    </defs>
    <text x="20" y="34" fill="url(#mixed-fill)">A <tspan fill="black">B</tspan></text>
  </svg>`);
  expect(exampleSvgTextMeasurements(stage)(label).ratio).toBe(1);
});
