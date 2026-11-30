// @spec:241-ki-workflow
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-workflow.js';
import type { KiWorkflowChangeDetail, KiWorkflowNodeData } from './workflow-graph';

const browser = commands as unknown as {
  pressAndReleasePointer(start: Point, end?: Point): Promise<void>;
  emulateReducedMotion(value: 'reduce' | null): Promise<void>;
};
interface Point {
  x: number;
  y: number;
}

const styles = document.createElement('style');
const fixture = document.createElement('main');
const viewport = () => page.getByRole('region', { name: 'Urgent tickets' });
const step = (name: string) => page.getByRole('group', { name: new RegExp(name) });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const edges = [{ from: 'ticket', to: 'classify', label: 'Urgent', state: 'active' as const }];
const nodes: readonly KiWorkflowNodeData[] = [
  { id: 'ticket', type: 'Trigger', title: 'New ticket', x: 0, y: 0 },
  { id: 'classify', type: 'Agent', title: 'Classify ticket', x: 240, y: 64, status: 'running' },
  { id: 'page', type: 'Action', title: 'Page on-call', x: 470, y: 0 },
];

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

function mount(editable = false, initialEdges = edges) {
  const element = document.createElement('ki-workflow');
  element.label = 'Urgent tickets';
  element.editable = editable;
  element.nodes = nodes;
  element.edges = initialEdges;
  element.style.inlineSize = 'min(640px, 100%)';
  const edit = vi.fn<(detail: KiWorkflowChangeDetail) => void>();
  const activate = vi.fn<(detail: { id: string }) => void>();
  element.addEventListener('ki-change', (event) => {
    edit(event.detail);
  });
  element.addEventListener('ki-node-activate', (event) => {
    activate(event.detail);
  });
  fixture.append(element);
  return { element, edit, activate };
}

function one(root: ParentNode, selector: string): Element {
  const result = root.querySelector(selector);
  if (!result) throw new Error(`Missing ${selector}`);
  return result;
}

function view(element: HTMLKiWorkflowElement) {
  if (!element.shadowRoot) throw new Error('Workflow did not render');
  return element.shadowRoot;
}

function node(element: HTMLKiWorkflowElement, id: string) {
  return one(view(element), `[part="step"][data-step="${id}"]`) as HTMLElement;
}

function port(element: HTMLKiWorkflowElement, id: string, side: 'input' | 'output') {
  const shadow = node(element, id).firstElementChild?.shadowRoot;
  if (!shadow) throw new Error('Workflow step did not render');
  return one(shadow, `[part="${side}-port"]`);
}

function centre(element: Element) {
  const { x, y, width, height } = element.getBoundingClientRect();
  return { x: x + width / 2, y: y + height / 2 };
}

function path(element: HTMLKiWorkflowElement) {
  return view(element).querySelector<SVGPathElement>('[part="connection"]');
}

function separation(element: HTMLKiWorkflowElement, atEnd: boolean) {
  const edge = path(element);
  if (!edge) return Infinity;
  const transform = edge.getScreenCTM();
  if (!transform) return Infinity;
  const point = edge.getPointAtLength(atEnd ? edge.getTotalLength() : 0).matrixTransform(transform);
  const target = centre(port(element, atEnd ? 'classify' : 'ticket', atEnd ? 'input' : 'output'));
  return Math.hypot(point.x - target.x, point.y - target.y);
}

async function action(name: string) {
  await button('Workflow actions').click();
  await page.getByRole('menuitem', { name, exact: true }).click();
}

async function focusStep(name: string) {
  await expect.element(step(name)).toBeVisible();
  step(name).element().focus({ preventScroll: true });
}

it('S1 connects both measured centres after a step changes height', async () => {
  const { element } = mount();
  await expect.poll(() => separation(element, false)).toBeLessThan(1);
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  const before = path(element)?.getAttribute('d');
  element.nodes = nodes.map((item) =>
    item.id === 'classify'
      ? {
          ...item,
          statusText:
            'Working on a detailed classification for the incoming request and forwarding the result',
        }
      : item,
  );
  await expect.poll(() => path(element)?.getAttribute('d')).not.toBe(before);
  await expect.poll(() => separation(element, false)).toBeLessThan(1);
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
});

it('S2 pans with pointer and keyboard and zooms with button, wheel and keyboard', async () => {
  const { element } = mount();
  await expect.poll(() => path(element)).toBeTruthy();
  const region = viewport().element();
  region.focus();
  const rect = region.getBoundingClientRect();
  const start = { x: rect.x + 18, y: rect.y + 18 };
  const x = () => centre(node(element, 'ticket')).x;
  const width = () => node(element, 'ticket').getBoundingClientRect().width;
  const before = x();
  await browser.pressAndReleasePointer(start, { x: start.x + 31, y: start.y });
  await expect.poll(x).toBeGreaterThan(before + 25);
  expect(view(element).activeElement).toBe(region);
  const panned = x();
  await userEvent.keyboard('{ArrowRight}');
  await expect.poll(x).toBeLessThan(panned - 25);
  const zoomedOut = width();
  await userEvent.keyboard('+');
  await expect.poll(width).toBeGreaterThan(zoomedOut);
  const zoomedIn = width();
  const wheel = new WheelEvent('wheel', {
    ctrlKey: true,
    deltaY: 10,
    cancelable: true,
    clientX: start.x,
    clientY: start.y,
  });
  region.dispatchEvent(wheel);
  expect(wheel.defaultPrevented).toBe(true);
  await expect.poll(width).toBeLessThan(zoomedIn);
  expect(view(element).activeElement).toBe(region);
  const beforeButton = width();
  const zoomIn = button('Zoom in');
  await expect.element(zoomIn).toBeVisible();
  zoomIn.element().focus();
  await zoomIn.click();
  await expect.poll(width).toBeGreaterThan(beforeButton);
  await expect.element(zoomIn).toHaveFocus();
});

it('S3 follows links with arrows and reaches both ends', async () => {
  const { element } = mount();
  await focusStep('New ticket');
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(step('Classify ticket')).toHaveFocus();
  expect(node(element, 'classify').tabIndex).toBe(0);
  expect(node(element, 'ticket').tabIndex).toBe(-1);
  await userEvent.keyboard('{End}');
  await expect.element(step('Page on-call')).toHaveFocus();
  await userEvent.keyboard('{Home}');
  await expect.element(step('New ticket')).toHaveFocus();
});

it('S3 reveals a connected step outside a narrow canvas', async () => {
  const { element } = mount();
  element.style.inlineSize = '240px';
  element.nodes = nodes.map((item) => (item.id === 'classify' ? { ...item, x: 1200 } : item));
  await expect.poll(() => path(element)).toBeTruthy();
  await focusStep('New ticket');
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(step('Classify ticket')).toHaveFocus();
  await expect
    .poll(() => {
      const card = node(element, 'classify').getBoundingClientRect();
      const canvas = viewport().element().getBoundingClientRect();
      return card.left >= canvas.left && card.right <= canvas.right;
    })
    .toBe(true);
});

it('S4 selects and activates a step with Enter and a pointer', async () => {
  const { activate, element } = mount();
  await focusStep('Classify ticket');
  await userEvent.keyboard('{Enter}');
  await expect.element(step('Classify ticket')).toHaveAttribute('aria-current', 'true');
  await step('New ticket').click();
  await expect.poll(() => element.selected).toBe('ticket');
  expect(activate.mock.calls).toEqual([[{ id: 'classify' }], [{ id: 'ticket' }]]);
});

it('S5 exposes ordered steps and annotated connections in an accessible list', async () => {
  const { activate } = mount();
  await button('Show list').click();
  await expect.element(viewport()).not.toBeInTheDocument();
  const list = page.getByRole('list', { name: 'Urgent tickets' });
  await expect.element(list).toHaveTextContent('Classify ticket · Urgent · Active');
  await expect.element(list).toHaveTextContent('Agent · Running');
  expect(list.element().children[0]?.textContent).toContain('New ticket');
  expect(list.element().children[1]?.textContent).toContain('Classify ticket');
  await button('Classify ticket').click();
  expect(activate).toHaveBeenCalledWith({ id: 'classify' });
  await expectAccessible(fixture);
});

it('S6 proposes a snapped drag and waits for host confirmation', async () => {
  const { element, edit } = mount(true);
  await expect.poll(() => path(element)).toBeTruthy();
  const start = centre(node(element, 'classify'));
  await browser.pressAndReleasePointer(start, { x: start.x + 29, y: start.y + 12 });
  const proposal = edit.mock.calls[0]?.[0];
  expect(proposal?.nodes[1]?.x).toBeGreaterThan(240);
  expect((proposal?.nodes[1]?.x ?? -1) % 8).toBe(0);
  expect(element.nodes?.[1]?.x).toBe(240);
  await expect.poll(() => centre(node(element, 'classify')).x).toBeCloseTo(start.x, 0);
  element.nodes = proposal?.nodes ?? [];
  await expect.poll(() => centre(node(element, 'classify')).x).toBeGreaterThan(start.x);
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  await expect.element(page.getByRole('status')).toHaveTextContent('Workflow updated: Move step');
});

it('S7 proposes equivalent keyboard and menu moves', async () => {
  const { edit } = mount(true);
  await focusStep('Classify ticket');
  await userEvent.keyboard('{Enter}{Shift>}{ArrowRight}{/Shift}');
  expect(edit.mock.calls[0]?.[0].nodes[1]?.x).toBe(256);
  await action('Move right');
  expect(edit.mock.calls[1]?.[0].nodes[1]?.x).toBe(256);
});

it('S8 proposes a step linked after the selection from the toolbar and menu', async () => {
  const { edit } = mount(true);
  await focusStep('Classify ticket');
  await userEvent.keyboard('{Enter}');
  await button('Add step').click();
  await action('Add step');
  expect(edit.mock.calls.map(([detail]) => detail.nodes.at(-1)?.title)).toEqual([
    'New step 1',
    'New step 1',
  ]);
  expect(edit.mock.calls.map(([detail]) => detail.edges.at(-1))).toEqual([
    { from: 'classify', to: 'step1' },
    { from: 'classify', to: 'step1' },
  ]);
});

it('S9 connects steps by dragging a port and through the same menu action', async () => {
  const { edit, element } = mount(true, []);
  await expect.element(step('New ticket')).toBeVisible();
  await expect
    .poll(
      () =>
        node(element, 'ticket').getBoundingClientRect().left -
        viewport().element().getBoundingClientRect().left,
    )
    .toBeGreaterThan(8);
  const start = centre(port(element, 'ticket', 'output'));
  await browser.pressAndReleasePointer(start, centre(node(element, 'classify')));
  expect(edit.mock.calls[0]?.[0].edges).toEqual([{ from: 'ticket', to: 'classify' }]);
  await action('Classify ticket');
  expect(edit.mock.calls[1]?.[0].edges).toEqual([{ from: 'ticket', to: 'classify' }]);
});

it('S10 proposes deletion and moves focus after confirmation', async () => {
  const { edit, element } = mount(true);
  const initial = [
    ...edges,
    { from: 'classify', to: 'page', label: 'Yes', state: 'active' as const },
  ];
  element.edges = initial;
  await focusStep('Classify ticket');
  await userEvent.keyboard('{Enter}');
  await action('Delete step');
  await focusStep('Classify ticket');
  await userEvent.keyboard('{Delete}');
  const proposal = edit.mock.calls[1]?.[0];
  expect(edit.mock.calls[0]?.[0]).toEqual(proposal);
  expect(proposal?.nodes.map(({ id }) => id)).toEqual(['ticket', 'page']);
  expect(proposal?.edges).toEqual([]);
  element.edges = proposal?.edges ?? [];
  element.nodes = proposal?.nodes ?? [];
  await expect.element(step('Page on-call')).toHaveFocus();
  await expect.element(page.getByRole('status')).toHaveTextContent('Workflow updated: Delete step');
});

it('S11 removes a connection from the selected step menu', async () => {
  const { edit } = mount(true);
  await focusStep('New ticket');
  await userEvent.keyboard('{Enter}');
  await action('Classify ticket');
  expect(edit).toHaveBeenCalledWith({ nodes, edges: [] });
});

it('S12 keeps read-only graphs unchanged', async () => {
  const { edit, element } = mount();
  await focusStep('New ticket');
  await userEvent.keyboard('{Delete}{Shift>}{ArrowRight}{/Shift}');
  expect(edit).not.toHaveBeenCalled();
  expect(element.nodes).toEqual(nodes);
  await expect.element(button('Workflow actions')).not.toBeInTheDocument();
  await expectAccessible(fixture);
});

it('S13 leaves active connections distinguishable and still under reduced motion', async () => {
  const { element } = mount();
  await expect.poll(() => path(element)).toBeTruthy();
  const edge = one(view(element), '[part="connection"]');
  await browser.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => getComputedStyle(edge).animationName).toBe('none');
    expect(getComputedStyle(edge).strokeDasharray).not.toBe('none');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S14 applies a canvas surface override', async () => {
  const { element } = mount();
  element.style.setProperty('--ki-workflow-canvas-bg', 'rgb(125, 172, 214)');
  await expect.element(viewport()).toHaveStyle({ backgroundColor: 'rgb(125, 172, 214)' });
});

it('S5 reads slotted headings, native IDs and JSON edges from HTML children', async () => {
  fixture.innerHTML = `
    <ki-workflow label="Urgent tickets" edges='[{"from":"ticket","to":"classify","label":"Urgent"}]'>
      <ki-workflow-node id="ticket" type="Trigger">New ticket</ki-workflow-node>
      <ki-workflow-node step-id="classify" type="Agent" heading="Classify ticket"></ki-workflow-node>
    </ki-workflow>`;
  await expect.element(step('New ticket')).toBeVisible();
  await button('Show list').click();
  const list = page.getByRole('list', { name: 'Urgent tickets' });
  await expect.element(list).toHaveTextContent('Classify ticket · Urgent');
  await expect.element(button('New ticket')).toBeVisible();
});
