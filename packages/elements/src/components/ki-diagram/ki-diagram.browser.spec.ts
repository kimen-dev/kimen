// @spec:253-ki-diagram
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-diagram.js';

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

beforeAll(() => {
  defineCustomElement();
  styles.textContent = tokensCss;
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

it('S4: switches to copyable source by pointer and back when view is set', async () => {
  const element = mount();
  const copy = page.getByRole('button', { name: 'Copy source' });
  const clipboard = Object.getOwnPropertyDescriptor(navigator, 'clipboard');
  const writeText = vi.fn().mockResolvedValue(undefined);
  Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });

  try {
    await radio('Source').click();
    await expect.element(copy).toBeVisible();
    await expect.element(image()).not.toBeInTheDocument();
    expect(element.getAttribute('view')).toBe('source');
    await copy.click();
    expect(writeText).toHaveBeenCalledWith(flow);
    element.setAttribute('view', 'diagram');
    await expect.element(image()).toBeVisible();
  } finally {
    if (clipboard) Object.defineProperty(navigator, 'clipboard', clipboard);
    else Reflect.deleteProperty(navigator, 'clipboard');
  }
});

it('S5: ArrowRight selects source when the drawing choice has focus', async () => {
  mount();
  await expect.element(radio('Diagram')).toBeChecked();
  (radio('Diagram').element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(radio('Source')).toHaveFocus();
  await expect.element(radio('Source')).toBeChecked();
  await expect.element(page.getByRole('button', { name: 'Copy source' })).toBeVisible();
});

it('S6: names and describes each image and keeps the source control separately reachable', async () => {
  mount();
  mount(state, { heading: 'Archive lifecycle', description: 'Archived orders are closed.' });
  await expect.element(image()).toHaveAccessibleDescription(description);
  await expect
    .element(page.getByRole('img', { name: 'Archive lifecycle' }))
    .toHaveAccessibleDescription('Archived orders are closed.');
  await expect.element(page.getByRole('radiogroup', { name: 'Show' }).first()).toBeVisible();
  await expectAccessible(fixture);
});

it('S7: identifies the unsupported line and keeps the original source available', async () => {
  const element = mount(invalid);
  await expect.element(page.getByRole('alert')).toHaveTextContent('Line 3');
  await expect.element(page.getByText('Unsupported or incomplete diagram syntax.')).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Copy source' })).toBeVisible();
  await expect.element(page.getByText('subgraph Unsupported')).toBeVisible();
  expect(element.shadowRoot?.querySelector('ki-code-block')?.textContent).toBe(invalid);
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

it('S9: downloads sized, styled, standalone SVG using the keyboard from the source view', async () => {
  const element = mount(flow, { view: 'source' });
  element.style.setProperty('--ki-diagram-edge-color', 'rgb(35, 91, 77)');
  const blob = vi.spyOn(URL, 'createObjectURL').mockReturnValue('blob:diagram-test');
  const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => undefined);
  const download = page.getByRole('button', { name: 'Download SVG' });
  await expect.element(download).toBeVisible();
  (download.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(click).toHaveBeenCalledOnce();
  expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('diagram.svg');
  const file = blob.mock.calls[0]?.[0];
  expect(file).toBeInstanceOf(Blob);
  const exported = new DOMParser().parseFromString(await (file as Blob).text(), 'image/svg+xml');
  expect(exported.documentElement.namespaceURI).toBe('http://www.w3.org/2000/svg');
  expect(exported.querySelector('title')?.textContent).toBe(heading);
  expect(exported.querySelector('desc')?.textContent).toBe(description);
  expect(exported.documentElement.hasAttribute('viewBox')).toBe(true);
  expect(exported.querySelector('polyline')?.style.stroke).toBe('rgb(35, 91, 77)');
  expect(svgText(exported.documentElement, 'Ready?').textContent).toBe('Ready?');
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
  await expect.element(page.getByRole('button', { name: 'Copy source' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Download SVG' })).not.toBeInTheDocument();
});
