// @spec:253-ki-diagram
import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { sceneSvgTextMeasurements } from '../../../browser-tests/contracts';
import { expectFocusRing } from '../../../browser-tests/design-rules';
import { exampleCodeBlocks } from '../../../browser-tests/doc-example-markdown';
import { contrast, over, parseColor, SCHEMES, THEMES } from '../../../browser-tests/modes';
import { defineCustomElement } from '../../../dist/components/ki-diagram.js';
import usageExamples from './usage/examples.md?raw';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const heading = 'Order lifecycle';
const description = 'An order is checked before shipping.';
const flow = `flowchart LR
  A[Order] --> B{Ready?}
  B -->|Yes| C[Ship]
  B -- No --> D[Repair] --> A`;
const sequence = `sequenceDiagram
participant C as Customer
participant S as Service
C->>S: Place order
S-->>C: Confirmed`;
const state = `stateDiagram-v2
[*] --> Open
Open --> Closed: Archive
Closed --> [*]`;
const invalid = 'flowchart TD\nA --> B\nsubgraph Unsupported';
const customSurface = { light: 'rgb(240, 255, 244)', dark: 'rgb(16, 37, 28)' };

beforeAll(() => {
  defineCustomElement();
  styles.textContent = `${tokensCss}
${material3Css}
[data-ki-theme='custom'] {
  --ki-diagram-bg: light-dark(${customSurface.light}, ${customSurface.dark});
  --ki-diagram-edge-color: light-dark(#164127, #d6ffe2);
}`;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  vi.restoreAllMocks();
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount(source: string | null = flow, props: Partial<HTMLKiDiagramElement> = {}) {
  const element = document.createElement('ki-diagram');
  Object.assign(element, { heading, description }, props);
  if (source !== null) element.source = source;
  fixture.append(element);
  return element;
}

function image() {
  return page.getByRole('img', { name: heading, exact: true });
}

function radio(name: string) {
  return page.getByRole('radio', { name, exact: true });
}

function svgText(svg: Element, label: string) {
  const text = [...svg.querySelectorAll('text')].find((item) => item.textContent === label);
  if (!text) throw new Error(`Missing SVG text: ${label}`);
  return text;
}

it('S1: draws a layered flowchart with a decision, labeled branches and a return path', async () => {
  mount();
  await expect.element(image()).toBeVisible();
  const svg = image().element();
  const order = svgText(svg, 'Order');
  const decision = svgText(svg, 'Ready?');
  const ship = svgText(svg, 'Ship');
  expect(order.x.baseVal.getItem(0).value).toBeLessThan(decision.x.baseVal.getItem(0).value);
  expect(decision.x.baseVal.getItem(0).value).toBeLessThan(ship.x.baseVal.getItem(0).value);
  expect(decision.parentElement?.querySelector('polygon')).toBeTruthy();
  expect(svgText(svg, 'Yes').textContent).toBe('Yes');
  expect(svgText(svg, 'No').textContent).toBe('No');
  const arrows = svg.querySelectorAll('polyline');
  expect(arrows).toHaveLength(4);
  expect(arrows[3]?.points.numberOfItems).toBeGreaterThan(4);
});

it('S1: meets 4.5:1 on the published process diagram fills and edge halos', async () => {
  const example = exampleCodeBlocks(usageExamples).find(({ lang }) => lang === 'html');
  if (!example) throw new Error('Missing process diagram example');
  const template = document.createElement('template');
  template.innerHTML = example.value;
  fixture.append(template.content);
  await expect.element(image()).toBeVisible();
  const svg = image().element();
  if (!(svg instanceof SVGSVGElement)) throw new Error('Missing process diagram SVG');

  const labels = [...svg.querySelectorAll('text')];
  expect(labels.map((label) => label.textContent).sort()).toEqual([
    'No',
    'Order',
    'Ready?',
    'Repair',
    'Ship',
    'Yes',
  ]);
  const measure = sceneSvgTextMeasurements(svg);
  for (const label of labels) {
    const { ratio, text } = measure(label);
    expect(ratio, text).toBeGreaterThanOrEqual(4.5);
  }
});

it('S1: renders competing branch labels in separate areas of the SVG', async () => {
  mount('flowchart LR\nA -->|Alpha| B\nA -->|Bravo| C\nD -->|Charlie| B\nD -->|Delta| C');
  await expect.element(image()).toBeVisible();
  const svg = image().element();
  const bounds = ['Alpha', 'Bravo', 'Charlie', 'Delta'].map((label) =>
    svgText(svg, label).getBoundingClientRect(),
  );

  for (const [index, a] of bounds.entries()) {
    for (const b of bounds.slice(index + 1)) {
      expect(a.bottom <= b.top || b.bottom <= a.top || a.right <= b.left || b.right <= a.left).toBe(
        true,
      );
    }
  }
});

it('S2: draws separate lanes and orders messages in time', async () => {
  mount(sequence);
  await expect.element(image()).toBeVisible();
  const svg = image().element();
  const x = (label: string) => svgText(svg, label).x.baseVal.getItem(0).value;
  const y = (label: string) => svgText(svg, label).y.baseVal.getItem(0).value;
  expect(x('Customer')).toBeLessThan(x('Service'));
  expect(y('Place order')).toBeLessThan(y('Confirmed'));
  expect(svg.querySelectorAll('line')).toHaveLength(2);
  const [request, reply] = svg.querySelectorAll('polyline');
  if (!request || !reply) throw new Error('Missing sequence message lines');
  expect(getComputedStyle(request).strokeDasharray).toBe('none');
  expect(getComputedStyle(reply).strokeDasharray).not.toBe('none');
});

it('S3: paints distinct state terminals and the transition label', async () => {
  mount(state);
  await expect.element(image()).toBeVisible();
  const svg = image().element();
  const open = svgText(svg, 'Open');
  const closed = svgText(svg, 'Closed');
  expect(open.y.baseVal.getItem(0).value).toBeLessThan(closed.y.baseVal.getItem(0).value);
  expect(svgText(svg, 'Archive').textContent).toBe('Archive');
  const terminals = [...svg.querySelectorAll('circle')];
  expect(terminals).toHaveLength(3);
  const [start, outer, inner] = terminals;
  if (!start || !outer || !inner) throw new Error('Missing state terminals');
  expect(inner.cy.baseVal.value).toBe(outer.cy.baseVal.value);
  expect(inner.r.baseVal.value).toBeLessThan(outer.r.baseVal.value);
  expect(getComputedStyle(start).fill).not.toBe(getComputedStyle(outer).fill);
});

it('S3: keeps a multiline self-transition label inside the SVG', async () => {
  const word = 'WideLabelWideLabel';
  mount(`stateDiagram-v2\nA --> A: ${`${word} `.repeat(8).trim()}`);
  await expect.element(image()).toBeVisible();
  const svg = image().element();
  if (!(svg instanceof SVGSVGElement)) throw new Error('Missing SVG image');
  const view = svg.viewBox.baseVal;
  const lines = [...svg.querySelectorAll('text')].filter((line) => line.textContent === word);
  expect(lines.length).toBeGreaterThan(1);
  for (const line of lines) {
    const box = line.getBBox();
    expect(box.x).toBeGreaterThanOrEqual(view.x);
    expect(box.y).toBeGreaterThanOrEqual(view.y);
    expect(box.x + box.width).toBeLessThanOrEqual(view.x + view.width);
    expect(box.y + box.height).toBeLessThanOrEqual(view.y + view.height);
  }
});

it('S4: switches to copyable source by pointer and back when view is set', async () => {
  const element = mount();
  await withClipboard(async (writeText) => {
    await radio('Source').click();
    await expect.element(image()).not.toBeInTheDocument();
    expect(element.getAttribute('view')).toBe('source');
    await copySource();
    expect(writeText).toHaveBeenCalledWith(flow);
    element.setAttribute('view', 'diagram');
    await expect.element(image()).toBeVisible();
  });
});

async function copySource() {
  const copy = page.getByRole('button', { name: 'Copy source' });
  await expect.element(copy).toBeVisible();
  await copy.click();
}

async function withClipboard(run: (writeText: ReturnType<typeof vi.fn>) => Promise<void>) {
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

  try {
    await run(writeText);
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
}

it('S5: ArrowRight selects source when the drawing choice has focus', async () => {
  mount();
  await expect.element(radio('Diagram')).toBeChecked();
  (radio('Diagram').element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(() => radio('Source').element().matches(':focus')).toBe(true);
  await expect.element(radio('Source')).toBeChecked();
  await expect.element(page.getByRole('button', { name: 'Copy source' })).toBeVisible();
});

it('S6: names and describes each image and gives each source its own named group', async () => {
  const order = mount();
  const archive = mount(state, {
    heading: 'Archive lifecycle',
    description: 'Archived orders are closed.',
  });
  await expect.element(image()).toHaveAccessibleDescription(description);
  await expect
    .element(page.getByRole('img', { name: 'Archive lifecycle' }))
    .toHaveAccessibleDescription('Archived orders are closed.');
  await expect.element(page.getByRole('radiogroup', { name: 'Show' }).first()).toBeVisible();
  await expectAccessible(fixture);

  order.view = 'source';
  archive.view = 'source';
  await expect.element(page.getByRole('group', { name: 'Source · Order lifecycle' })).toBeVisible();
  await expect
    .element(page.getByRole('group', { name: 'Source · Archive lifecycle' }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S7: identifies the unsupported line and keeps the original source available', async () => {
  const element = mount(invalid);
  const alert = page.getByRole('alert');
  await expect.element(alert.getByText('Line 3', { exact: true })).toBeVisible();
  await expect.element(alert.getByText('Unsupported or incomplete diagram syntax.')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Copy source' })).toBeVisible();
  await expect.element(page.getByText('subgraph Unsupported')).toBeVisible();
  await withClipboard(async (writeText) => {
    await copySource();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(invalid);
  });
  expect(element.shadowRoot?.querySelector('svg[role="img"]')).toBeNull();
  await expectAccessible(fixture);
  element.source = flow;
  await expect.element(image()).toBeVisible();
});

it('S8: displays bracketed data literally and updates direct text content', async () => {
  const label = '<image href=/x>';
  const element = mount(null);
  element.textContent = `flowchart TD\nA[${label}]`;
  await expect.element(image()).toBeVisible();
  const svg = image().element();
  expect(svg.textContent).toContain(label);
  expect(svg.querySelector('image')).toBeNull();
  if (element.firstChild) element.firstChild.nodeValue = 'flowchart TD\nB[Changed]';
  await expect.poll(() => image().element().querySelector('text')?.textContent).toBe('Changed');
});

const { downloadFromButton } = commands as unknown as {
  downloadFromButton: (name: string) => Promise<{ filename: string; text: string }>;
};

it('S9: delivers a standalone SVG by keyboard from the source view', async () => {
  const element = mount('flowchart LR\nA["Ready\u0000 & set?"] --> B[Go]', {
    heading: 'Order\u0000 lifecycle',
    description: 'An order is checked.\u0001',
    view: 'source',
  });
  element.style.setProperty('--ki-diagram-edge-color', 'rgb(35, 91, 77)');
  element.style.setProperty('--ki-diagram-node-bg', 'url("#custom-paint")');
  await expect.element(page.getByRole('button', { name: 'Download SVG' })).toBeVisible();

  const { filename, text } = await downloadFromButton('Download SVG');
  expect(filename).toBe('diagram.svg');
  expect(text).not.toContain('custom-paint');
  const exported = new DOMParser().parseFromString(text, 'image/svg+xml');
  expect(exported.documentElement.namespaceURI).toBe('http://www.w3.org/2000/svg');
  expect(exported.querySelector('title')?.textContent).toBe('Order� lifecycle');
  expect(exported.querySelector('desc')?.textContent).toBe('An order is checked.�');
  expect(exported.documentElement.hasAttribute('viewBox')).toBe(true);
  expect(exported.querySelector('polyline')?.style.stroke).toBe('rgb(35, 91, 77)');
  expect(svgText(exported.documentElement, 'Ready� & set?').textContent).toBe('Ready� & set?');
});

it('S10: paints the custom frame surface', async () => {
  const element = mount();
  element.style.setProperty('--ki-diagram-bg', 'rgb(226, 238, 242)');
  await expect.element(image()).toBeVisible();
  const frame = element.shadowRoot?.querySelector('[part="frame"]');
  expect(frame && getComputedStyle(frame).backgroundColor).toBe('rgb(226, 238, 242)');
});

it('S11: asks for missing frame information and displays source', async () => {
  mount(flow, { description: '' });
  await expect.element(page.getByText('Provide a diagram heading and description.')).toBeVisible();
  await withClipboard(async (writeText) => {
    await copySource();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(flow);
  });
  await expect.element(page.getByRole('button', { name: 'Download SVG' })).not.toBeInTheDocument();
});

it('bounds the multiline error preview while Copy source preserves the full draft', async () => {
  const source = `flowchart LR\r\n${'A[Order]\r\n'.repeat(2_000)}B[Last node]  `;
  const element = mount(source);
  await expect
    .element(page.getByRole('alert'))
    .toHaveTextContent('The diagram source is too long.');
  const preview = element.shadowRoot?.querySelector('ki-code-block');
  expect(preview?.textContent).toContain('A[Order]');
  expect(preview?.textContent).not.toContain('B[Last node]');
  expect(preview?.textContent.split(/\r\n|\r|\n/u).length).toBeLessThan(40);
  await withClipboard(async (writeText) => {
    await copySource();
    expect(writeText).toHaveBeenCalledExactlyOnceWith(source);
  });
});

it('S12: places the named image heading below a level four section', async () => {
  const section = document.createElement('h4');
  section.textContent = 'Orders';
  fixture.append(section);
  const element = mount();
  element.setAttribute('heading-level', '5');
  await expect.element(page.getByRole('heading', { name: heading, level: 5 })).toBeVisible();
  await expect.element(image()).toHaveAccessibleName(heading);
  element.setAttribute('heading-level', 'invalid');
  await expect.element(page.getByRole('heading', { name: heading, level: 3 })).toBeVisible();
});

it.each(
  [...THEMES, 'custom'].flatMap((theme) =>
    SCHEMES.flatMap((scheme) => [false, true].map((more) => ({ theme, scheme, more }))),
  ),
)(
  'S15: separates edge text from its connector in $theme $scheme (more contrast: $more)',
  async ({ theme, scheme, more }) => {
    const region = mount(flow);
    region.setAttribute('data-ki-theme', theme);
    region.setAttribute('data-ki-color-scheme', scheme);
    if (more) region.setAttribute('data-ki-contrast', 'more');

    await expect.element(image()).toBeVisible();
    const svg = image().element();
    const canvas = svg.querySelector('rect.canvas');
    const text = svgText(svg, 'Yes');
    const anchor = new DOMPoint(text.x.baseVal.getItem(0).value, text.y.baseVal.getItem(0).value);
    const edge = [...svg.querySelectorAll<SVGPolylineElement>('polyline.edge')].find((line) =>
      line.isPointInStroke(anchor),
    );
    if (!canvas || !edge) throw new Error('Expected the Yes label to cross a connector');
    const surface = parseColor(getComputedStyle(canvas).fill);
    const connector = getComputedStyle(edge);
    const label = getComputedStyle(text);
    const halo = parseColor(label.stroke);
    const ink = parseColor(label.fill);

    expect(label.paintOrder.split(' ')[0]).toBe('stroke');
    expect(Number.parseFloat(label.strokeWidth)).toBeGreaterThan(
      Number.parseFloat(connector.strokeWidth),
    );
    if (theme === 'custom') {
      expect(surface).toEqual(parseColor(customSurface[scheme]));
    }
    expect(halo).toEqual(surface);
    expect(halo.a).toBe(1);
    expect(Number(label.strokeOpacity)).toBe(1);
    expect(Number(label.opacity)).toBe(1);
    const minimum = more ? 7 : 4.5;
    expect(contrast(ink, surface)).toBeGreaterThanOrEqual(minimum);
    expect(contrast(ink, halo)).toBeGreaterThanOrEqual(minimum);
    expect(contrast(parseColor(connector.stroke), halo)).toBeGreaterThanOrEqual(minimum);
  },
);

it.each(
  THEMES.flatMap((theme) =>
    SCHEMES.flatMap((scheme) => [false, true].map((more) => ({ theme, scheme, more }))),
  ),
)(
  'S16: draws one ring inside the scrolling drawing in $theme $scheme (more contrast: $more)',
  async ({ theme, scheme, more }) => {
    const element = mount();
    element.setAttribute('data-ki-theme', theme);
    element.setAttribute('data-ki-color-scheme', scheme);
    if (more) element.setAttribute('data-ki-contrast', 'more');
    element.style.inlineSize = '12rem';
    await expect.element(image()).toBeVisible();
    const viewport = element.shadowRoot?.querySelector<HTMLElement>('[part="viewport"]');
    const canvas = viewport?.querySelector('rect.canvas');
    if (!viewport || !canvas) throw new Error('Missing the scrolling drawing');
    await expect.poll(() => viewport.scrollWidth > viewport.clientWidth).toBe(true);

    (radio('Diagram').element() as HTMLElement).focus();
    await userEvent.keyboard('{Tab}');
    await expect.poll(() => element.shadowRoot?.activeElement).toBe(viewport);

    const ring = getComputedStyle(viewport);
    const width = Number.parseFloat(ring.outlineWidth);
    if (!more) expectFocusRing(viewport, { inset: true });
    expect(ring.outlineStyle).toBe('solid');
    expect(width).toBeGreaterThan(0);
    // Flush inside the edge at every ring width, with no glow for the edge to cut.
    expect(Number.parseFloat(ring.outlineOffset)).toBeCloseTo(-width, 1);
    expect(ring.boxShadow).toBe('none');
    const surface = parseColor(getComputedStyle(canvas).fill);
    const ink = over(parseColor(ring.outlineColor), surface);
    expect(contrast(ink, surface)).toBeGreaterThanOrEqual(3);
  },
);
