// @spec:241-ki-workflow
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, type Locator, page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-workflow.js';
import type { KiWorkflowChangeDetail, KiWorkflowEdge, KiWorkflowNodeData } from './workflow-graph';
import { mediaPreferencePollOptions } from '../../../browser-tests/media-preference';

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
const step = (name: string) => viewport().getByRole('group', { name, exact: true });
const button = (name: string) => page.getByRole('button', { name, exact: true });
const ticketName = 'Trigger, New ticket';
const classifyName = 'Agent, Classify ticket, Running';
const pageName = 'Action, Page on-call';
const announcement = (text: string) => page.getByRole('status').filter({ hasText: text });
const edges = [{ from: 'ticket', to: 'classify', label: 'Urgent', state: 'active' }] as const;
const nodes = [
  { id: 'ticket', type: 'Trigger', title: 'New ticket', x: 0, y: 0 },
  { id: 'classify', type: 'Agent', title: 'Classify ticket', x: 240, y: 64, status: 'running' },
  { id: 'page', type: 'Action', title: 'Page on-call', x: 470, y: 0 },
] as const satisfies readonly KiWorkflowNodeData[];

beforeAll(() => {
  defineCustomElement();
  styles.textContent = `${tokensCss}\n${material3Css}`;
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

function mount(editable = false, initialEdges: readonly KiWorkflowEdge[] = edges) {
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
  const trigger = button('Workflow actions');
  await expect.element(trigger).toBeVisible();
  trigger.element().focus();
  await userEvent.keyboard('{Enter}');
  const item = page.getByRole('menuitem', { name, exact: true });
  await expect.element(item).toBeVisible();
  await userEvent.keyboard('{Home}');
  const count = view(one(fixture, 'ki-workflow') as HTMLKiWorkflowElement).querySelectorAll(
    'ki-menu-item',
  ).length;
  for (let index = 0; index < count && !item.element().matches(':focus'); index++) {
    await userEvent.keyboard('{ArrowDown}');
  }
  await expectFocus(item);
  await userEvent.keyboard('{Enter}');
}

async function expectFocus(locator: Locator) {
  // :focus follows the control inside its shadow root.
  await expect.poll(() => locator.query()?.matches(':focus')).toBe(true);
}

async function showList() {
  await button('Show list').click();
  await expect.element(page.getByRole('list', { name: 'Urgent tickets' })).toBeVisible();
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

it('S1 and S5 measure ports and switch views when animation frames are suspended', async () => {
  // Stencil schedules updates by timer when the document is hidden.
  const hidden = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
  const frame = vi.spyOn(window, 'requestAnimationFrame').mockReturnValue(1);
  try {
    const { element } = mount();
    await expect.poll(() => separation(element, false)).toBeLessThan(1);
    await expect.poll(() => separation(element, true)).toBeLessThan(1);
    element.listView = true;
    await expect
      .poll(() => view(element).querySelector('[part="list"]')?.children.length)
      .toBe(nodes.length);
  } finally {
    frame.mockRestore();
    hidden.mockRestore();
  }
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
  await expectFocus(zoomIn);
});

it('S3 follows links with arrows and reaches both ends', async () => {
  const { element } = mount();
  await focusStep(ticketName);
  await userEvent.keyboard('{ArrowRight}');
  await expectFocus(step(classifyName));
  await expect.poll(() => node(element, 'classify').tabIndex).toBe(0);
  expect(node(element, 'ticket').tabIndex).toBe(-1);
  await userEvent.keyboard('{End}');
  await expectFocus(step(pageName));
  await userEvent.keyboard('{Home}');
  await expectFocus(step(ticketName));
});

it('S3 reveals a connected step outside a narrow canvas', async () => {
  const { element } = mount();
  element.style.inlineSize = '240px';
  element.nodes = nodes.map((item) => (item.id === 'classify' ? { ...item, x: 1200 } : item));
  await expect.poll(() => path(element)).toBeTruthy();
  await focusStep(ticketName);
  await userEvent.keyboard('{ArrowRight}');
  await expectFocus(step(classifyName));
  await expect
    .poll(() => {
      const card = node(element, 'classify').getBoundingClientRect();
      const canvas = viewport().element().getBoundingClientRect();
      return (
        card.left >= canvas.left &&
        card.left < canvas.right &&
        Math.min(card.right, canvas.right) - card.left >=
          Math.min(card.width, canvas.width - 32) - 0.5
      );
    })
    .toBe(true);
});

it('S2 restores the original fitted positions after zooming and panning', async () => {
  const { element } = mount();
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  const region = viewport().element();
  const card = node(element, 'ticket');
  const original = centre(card);
  const width = card.getBoundingClientRect().width;

  region.focus();
  await userEvent.keyboard('+{ArrowRight}{ArrowDown}');
  await expect.poll(() => card.getBoundingClientRect().width).toBeGreaterThan(width);
  await expect.poll(() => centre(card)).not.toEqual(original);

  await userEvent.keyboard('0');
  await expect.poll(() => card.getBoundingClientRect().width).toBeCloseTo(width);
  await expect
    .poll(() => Math.hypot(centre(card).x - original.x, centre(card).y - original.y))
    .toBeLessThan(1);
  await expect.poll(() => separation(element, false)).toBeLessThan(1);
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  await expectFocus(viewport());
});

it('S4 selects and activates a step with Enter and a pointer', async () => {
  const { activate, element } = mount();
  await focusStep(classifyName);
  await userEvent.keyboard('{Enter}');
  await expect.element(step(classifyName)).toHaveAttribute('aria-current', 'true');
  await step(ticketName).click();
  await expect.poll(() => element.selected).toBe('ticket');
  expect(activate.mock.calls).toEqual([[{ id: 'classify' }], [{ id: 'ticket' }]]);
});

it('S5 exposes ordered steps and annotated connections in an accessible list', async () => {
  const { activate, element } = mount();
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  await showList();
  expect(view(element).querySelector('[part="canvas"]')).toBeNull();
  const list = page.getByRole('list', { name: 'Urgent tickets' });
  await expect
    .element(list.getByText('Classify ticket · Urgent · Active', { exact: true }))
    .toBeVisible();
  await expect.element(list.getByText('Agent · Running', { exact: true })).toBeVisible();
  expect(list.element().children[0]?.textContent).toContain('New ticket');
  expect(list.element().children[1]?.textContent).toContain('Classify ticket');
  await button('Classify ticket').click();
  expect(activate).toHaveBeenCalledWith({ id: 'classify' });
  await expectAccessible(fixture);
});

it.each(['light', 'dark'])(
  'S5 keeps the Material 3 %s list marker inside its row',
  async (scheme) => {
    const { element } = mount();
    element.setAttribute('data-ki-theme', 'material3');
    element.setAttribute('data-ki-color-scheme', scheme);
    await showList();
    const selected = button('Classify ticket');
    await selected.click();
    await expect.element(selected).toHaveAttribute('aria-current', 'true');
    const row = selected.element();
    const marker = one(row, '.selection-marker').getBoundingClientRect();
    const bounds = row.getBoundingClientRect();
    const radius = 8;
    expect(getComputedStyle(row).borderRadius).toBe(`${String(radius)}px`);
    expect(marker.height).toBeGreaterThan(0);
    expect(marker.left).toBeGreaterThanOrEqual(bounds.left + radius / 4);
    expect(marker.right).toBeLessThan(bounds.right);
    expect(marker.top).toBeGreaterThanOrEqual(bounds.top + radius / 2);
    expect(marker.bottom).toBeLessThanOrEqual(bounds.bottom - radius / 2);
    element.style.setProperty('--ki-button-sm-radius', '3px');
    expect(getComputedStyle(row).borderRadius).toBe('8px');
    element.style.setProperty('--ki-workflow-list-step-radius', 'initial');
    expect(getComputedStyle(row).borderRadius).toBe('3px');
  },
);

it('S16 starts in the declared list and measures connections when the canvas opens', async () => {
  fixture.innerHTML = `
    <ki-workflow label="Urgent tickets" list-view edges='${JSON.stringify(edges)}'>
      <ki-workflow-node step-id="ticket" type="Trigger" heading="New ticket"></ki-workflow-node>
      <ki-workflow-node step-id="classify" type="Agent" heading="Classify ticket"></ki-workflow-node>
    </ki-workflow>`;
  const element = one(fixture, 'ki-workflow') as HTMLKiWorkflowElement;
  const list = page.getByRole('list', { name: 'Urgent tickets' });
  await expect.element(list).toBeVisible();
  expect(view(element).querySelector('[part="canvas"]')).toBeNull();
  expect(
    [...list.element().children].map((row) => row.querySelector('button')?.textContent.trim()),
  ).toEqual(['New ticket', 'Classify ticket']);

  await button('Show canvas').click();
  await expect.element(viewport()).toBeVisible();
  await expect.poll(() => separation(element, false)).toBeLessThan(1);
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  expect(element.hasAttribute('list-view')).toBe(false);

  const scale = (path(element)?.getScreenCTM()?.a ?? 0) * 1.25;
  await button('Zoom in').click();
  await expect
    .element(announcement(`Zoom ${String(Math.round(scale * 100))}%`))
    .toBeInTheDocument();
  element.setAttribute('list-view', '');
  await expect.element(list).toBeVisible();
  await button('Show canvas').click();
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  expect(path(element)?.getScreenCTM()?.a).toBeCloseTo(scale);
  // The wheel listener belongs to the replacement canvas.
  viewport()
    .element()
    .dispatchEvent(new WheelEvent('wheel', { ctrlKey: true, deltaY: -1, cancelable: true }));
  await expect
    .element(announcement(`Zoom ${String(Math.round(scale * 110))}%`))
    .toBeInTheDocument();
});

it('S6 proposes a snapped drag and waits for host confirmation', async () => {
  const { element, edit } = mount(true, [...edges, { from: 'classify', to: 'page' }]);
  // Edges touching all three cards wait for the full initial fit.
  await document.fonts.ready;
  await expect.poll(() => view(element).querySelectorAll('[part="connection"]').length).toBe(2);
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  const card = node(element, 'classify');
  const start = centre(card);
  const scale = path(element)?.getScreenCTM()?.a ?? 0;
  expect(scale).toBeGreaterThan(0);
  // Use world-space offsets clear of either snap midpoint after pointer rounding.
  await browser.pressAndReleasePointer(start, {
    x: start.x + 31 * scale,
    y: start.y + 17 * scale,
  });
  await expect.poll(() => edit.mock.calls.length).toBe(1);
  const proposal = edit.mock.calls[0]?.[0];
  expect(proposal?.nodes[1]).toMatchObject({ x: 272, y: 80 });
  expect(element.nodes?.[1]).toMatchObject({ x: 240, y: 64 });
  const position = () => {
    const matrix = new DOMMatrixReadOnly(getComputedStyle(card).transform);
    return { x: matrix.m41, y: matrix.m42 };
  };
  await expect.poll(position).toEqual({ x: 240, y: 64 });
  element.nodes = proposal?.nodes ?? [];
  await expect.poll(position).toEqual({ x: 272, y: 80 });
  await expect.poll(() => separation(element, true)).toBeLessThan(1);
  await expect.element(announcement('Workflow updated: Move step')).toBeInTheDocument();
});

it('S7 proposes equivalent keyboard and menu moves', async () => {
  const { edit } = mount(true);
  await focusStep(classifyName);
  await userEvent.keyboard('{Enter}{Shift>}{ArrowRight}{/Shift}');
  expect(edit.mock.calls[0]?.[0].nodes[1]?.x).toBe(256);
  await action('Move right');
  expect(edit.mock.calls[1]?.[0].nodes[1]?.x).toBe(256);
});

it('S8 proposes a step linked after the selection from the toolbar and menu', async () => {
  const { edit } = mount(true);
  await focusStep(classifyName);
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
  await expect.element(step(ticketName)).toBeVisible();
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
  await focusStep(classifyName);
  await userEvent.keyboard('{Enter}');
  await action('Delete step');
  await focusStep(classifyName);
  await userEvent.keyboard('{Delete}');
  const proposal = edit.mock.calls[1]?.[0];
  expect(edit.mock.calls[0]?.[0]).toEqual(proposal);
  expect(proposal?.nodes.map(({ id }) => id)).toEqual(['ticket', 'page']);
  expect(proposal?.edges).toEqual([]);
  element.edges = proposal?.edges ?? [];
  element.nodes = proposal?.nodes ?? [];
  await expectFocus(step(pageName));
  await expect.element(announcement('Workflow updated: Delete step')).toBeInTheDocument();
});

it('S11 removes a connection from the selected step menu', async () => {
  const { edit } = mount(true);
  await focusStep(ticketName);
  await userEvent.keyboard('{Enter}');
  await action('Classify ticket');
  expect(edit).toHaveBeenCalledWith({ nodes, edges: [] });
});

it('S12 keeps read-only graphs unchanged', async () => {
  const { edit, element } = mount();
  await focusStep(ticketName);
  await userEvent.keyboard('{Delete}{Shift>}{ArrowRight}{/Shift}');
  expect(edit).not.toHaveBeenCalled();
  expect(element.nodes).toEqual(nodes);
  await expect.element(button('Workflow actions')).not.toBeInTheDocument();
  await expectAccessible(fixture);
});

it('S13 leaves active connections distinguishable and still under reduced motion', async () => {
  const { element } = mount(false, [...edges, { from: 'classify', to: 'page' }]);
  await expect.poll(() => view(element).querySelectorAll('[part="connection"]').length).toBe(2);
  const edge = one(view(element), '[part="connection"][data-state="active"]');
  const idle = one(view(element), '[part="connection"]:not([data-state])');
  await browser.emulateReducedMotion('reduce');
  try {
    await expect
      .poll(() => getComputedStyle(edge).animationName, mediaPreferencePollOptions)
      .toBe('none');
    expect(getComputedStyle(idle).strokeDasharray).toBe('none');
    expect(getComputedStyle(edge).strokeDasharray).not.toBe(getComputedStyle(idle).strokeDasharray);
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
  await expect.element(step(ticketName)).toBeVisible();
  await showList();
  const list = page.getByRole('list', { name: 'Urgent tickets' });
  await expect.element(list.getByText('Classify ticket · Urgent', { exact: true })).toBeVisible();
  await expect.element(button('New ticket')).toBeVisible();
});

function firstProposal(calls: readonly [KiWorkflowChangeDetail][]) {
  const value = calls[0]?.[0];
  if (!value) throw new Error('Workflow did not propose the edit');
  return value;
}

function confirm(element: HTMLKiWorkflowElement, proposal: KiWorkflowChangeDetail) {
  element.nodes = proposal.nodes;
  element.edges = proposal.edges;
}

function dispatchPointers(region: Element) {
  // Synthetic contacts have no native capture. The component still handles real
  // PointerEvents through the viewport, including secondary touch contacts.
  const captures = new Set<number>();
  const set = vi.spyOn(region, 'setPointerCapture').mockImplementation((id) => {
    captures.add(id);
  });
  const has = vi.spyOn(region, 'hasPointerCapture').mockImplementation((id) => captures.has(id));
  const release = vi.spyOn(region, 'releasePointerCapture').mockImplementation((id) => {
    captures.delete(id);
  });
  return {
    dispatch(type: string, target: Element, point: Point, pointerId = 1, pointerType = 'mouse') {
      target.dispatchEvent(
        new PointerEvent(type, {
          pointerId,
          pointerType,
          isPrimary: pointerId === 1,
          clientX: point.x,
          clientY: point.y,
          bubbles: true,
          cancelable: true,
          composed: true,
        }),
      );
    },
    restore() {
      set.mockRestore();
      has.mockRestore();
      release.mockRestore();
    },
  };
}

it('S1 keeps Arabic labels centred and reattaches to mirrored ports when inherited direction changes', async () => {
  const { element } = mount(false, [{ ...edges[0], label: 'عاجل' }]);
  await expect.poll(() => separation(element, false)).toBeLessThan(1);
  const label = one(view(element), '[part="connection-label"]');
  const assertMidpoint = () => {
    const start = centre(port(element, 'ticket', 'output'));
    const end = centre(port(element, 'classify', 'input'));
    const midpoint = centre(label);
    return Math.hypot(midpoint.x - (start.x + end.x) / 2, midpoint.y - (start.y + end.y) / 2);
  };
  await expect.poll(assertMidpoint).toBeLessThan(2);
  const old = path(element)?.getAttribute('d');
  fixture.dir = 'rtl';
  try {
    await expect.poll(() => path(element)?.getAttribute('d')).not.toBe(old);
    await expect.poll(() => separation(element, false)).toBeLessThan(1);
    await expect.poll(() => separation(element, true)).toBeLessThan(1);
    await expect.poll(assertMidpoint).toBeLessThan(2);
  } finally {
    fixture.removeAttribute('dir');
  }
});

it('S2 pinches about the midpoint and clamps zoom at 50% and 200% without moving focus', async () => {
  const { element } = mount();
  await expect.poll(() => path(element)).toBeTruthy();
  const region = viewport().element();
  region.focus();
  const point = centre(node(element, 'classify'));
  const width = () => node(element, 'classify').getBoundingClientRect().width;
  const pointers = dispatchPointers(region);
  const touch = (type: string, offset: number, id: number) => {
    pointers.dispatch(type, region, { x: point.x + offset, y: point.y }, id, 'touch');
  };
  try {
    touch('pointerdown', -20, 1);
    touch('pointerdown', 20, 2);
    touch('pointermove', -120, 1);
    touch('pointermove', 120, 2);
    await expect.element(announcement('Zoom 200%')).toBeInTheDocument();
    const maximum = width();
    expect(centre(node(element, 'classify')).x).toBeCloseTo(point.x, 0);
    touch('pointermove', -2, 1);
    touch('pointermove', 2, 2);
    await expect.element(announcement('Zoom 50%')).toBeInTheDocument();
    await expect.poll(width).toBeCloseTo(maximum / 4, 0);
    expect(centre(node(element, 'classify')).x).toBeCloseTo(point.x, 0);
    touch('pointerup', 2, 2);
    touch('pointerup', -2, 1);
    expect(view(element).activeElement).toBe(region);
  } finally {
    pointers.restore();
  }
});

it('S5 lists a confirmed successor and its connection only after the host applies it', async () => {
  const { edit, element } = mount(true);
  await showList();
  await button('Classify ticket').click();
  await button('Add step').click();
  await expect.element(button('New step 1')).not.toBeInTheDocument();
  confirm(element, firstProposal(edit.mock.calls));
  await expect.element(button('New step 1')).toBeVisible();
  await expect
    .element(page.getByRole('list', { name: 'Connections' }).last())
    .toHaveTextContent('New step 1');
});

it('S6 preserves an earlier confirmation when another move is still outstanding', async () => {
  const { element, edit } = mount(true);
  await focusStep(ticketName);
  await userEvent.keyboard('{Shift>}{ArrowRight}{/Shift}');
  await focusStep(classifyName);
  await userEvent.keyboard('{Shift>}{ArrowDown}{/Shift}');
  confirm(element, firstProposal(edit.mock.calls));
  await expect.element(announcement('Workflow updated: Move step')).toBeInTheDocument();
  expect(element.nodes?.[0]?.x).toBe(16);
  expect(element.nodes?.[1]?.y).toBe(64);
  await expectFocus(step(classifyName));
});

it('S8 announces delayed Add while leaving focus after the workflow', async () => {
  const { element, edit } = mount(true);
  const outside = document.createElement('input');
  fixture.append(outside);
  await button('Add step').click();
  const toggle = button('Show list');
  toggle.element().focus();
  await userEvent.keyboard('{Tab}');
  expect(document.activeElement).toBe(outside);
  confirm(element, firstProposal(edit.mock.calls));
  await expect.element(announcement('Workflow updated: Add step')).toBeInTheDocument();
  expect(document.activeElement).toBe(outside);
});

it.each(['status', 'source', 'cancel'] as const)(
  'S6 handles %s during a captured move',
  async (change) => {
    const { element, edit } = mount(true);
    await expect.poll(() => path(element)).toBeTruthy();
    const region = viewport().element();
    const source = node(element, 'classify');
    const start = centre(source);
    const end = { x: start.x + 32, y: start.y };
    const pointers = dispatchPointers(region);
    try {
      pointers.dispatch('pointerdown', source, start);
      pointers.dispatch('pointermove', region, end);
      await expect.poll(() => centre(source).x).toBeGreaterThan(start.x + 20);
      if (change === 'cancel') pointers.dispatch('pointercancel', region, end);
      else {
        element.nodes = nodes.map((item) =>
          change === 'status'
            ? item.id === 'page'
              ? { ...item, status: 'done' }
              : item
            : item.id === 'classify'
              ? { ...item, x: item.x + 8 }
              : item,
        );
        if (change === 'status')
          await expect.element(step('Action, Page on-call, Done')).toBeVisible();
        else await expect.poll(() => centre(source).x).toBeLessThan(start.x + 12);
      }
      pointers.dispatch('pointerup', region, end);
      if (change === 'status') {
        expect(edit.mock.calls[0]?.[0].nodes[2]?.status).toBe('done');
        expect(edit.mock.calls[0]?.[0].nodes[1]?.x).toBeGreaterThan(240);
      } else {
        await expect.poll(() => centre(source).x).toBeLessThan(start.x + 12);
        expect(edit).not.toHaveBeenCalled();
      }
    } finally {
      pointers.restore();
    }
  },
);

it('S9 rejects releasing a captured connection over a clipped step', async () => {
  const { element, edit } = mount(true, []);
  element.style.inlineSize = '240px';
  const region = viewport();
  await expect.element(region).toBeVisible();
  await button('Fit to view').click();
  await focusStep(ticketName);
  const target = () => centre(node(element, 'page'));
  const right = region.element().getBoundingClientRect().right;
  await expect
    .poll(() => node(element, 'page').getBoundingClientRect().left)
    .toBeGreaterThan(right);
  const start = centre(port(element, 'ticket', 'output'));
  expect(start.x).toBeGreaterThan(region.element().getBoundingClientRect().left);
  expect(start.x).toBeLessThan(right);
  await browser.pressAndReleasePointer(start, target());
  expect(edit).not.toHaveBeenCalled();
});

it('S10 restores focus after the host removes a focused list step and then the last step', async () => {
  const { element } = mount();
  await showList();
  await expect.element(button('New ticket')).toBeVisible();
  button('New ticket').element().focus();
  await userEvent.keyboard('{Tab}');
  await expectFocus(button('Classify ticket'));
  expect(element.selected).toBe('');
  element.nodes = [nodes[0], nodes[2]];
  await expectFocus(button('Page on-call'));
  element.nodes = [nodes[0]];
  await expectFocus(button('New ticket'));
  element.nodes = [];
  await expectFocus(button('Show canvas'));
});

it('S2 pans without rereading all port rectangles or building the hidden list', async () => {
  const { element } = mount();
  element.nodes = Array.from({ length: 200 }, (_, index) => ({
    ...nodes[0],
    id: String(index),
    x: index * 240,
  }));
  element.edges = Array.from({ length: 199 }, (_, index) => ({
    from: String(index),
    to: String(index + 1),
  }));
  await expect.poll(() => view(element).querySelectorAll('[part="connection"]').length).toBe(199);
  const region = viewport().element();
  region.focus();
  const sample = port(element, '1', 'input');
  const readRect = vi.spyOn(sample, 'getBoundingClientRect');
  try {
    const start = centre(node(element, '0')).x;
    expect(view(element).querySelector('[part="list"]')).toBeNull();
    await userEvent.keyboard('{ArrowLeft}');
    await expect.poll(() => centre(node(element, '0')).x).toBeGreaterThan(start);
    await new Promise<void>((resolve) => {
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          resolve();
        });
      });
    });
    expect(readRect).not.toHaveBeenCalled();
  } finally {
    readRect.mockRestore();
  }
});

it('leaves a visible non-colour selection marker when focus moves to the editor', async () => {
  const { element } = mount(true);
  await focusStep(classifyName);
  await userEvent.keyboard('{Enter}');
  button('Add step').element().focus();
  await expect.element(step(classifyName)).toHaveAttribute('aria-current', 'true');
  const selected = node(element, 'classify').firstElementChild?.shadowRoot;
  const idle = node(element, 'ticket').firstElementChild?.shadowRoot;
  if (!selected || !idle) throw new Error('Step cards did not render');
  await expect.poll(() => selected.querySelector('.selection-marker')).toBeTruthy();
  const marker = one(selected, '.selection-marker');
  const bounds = marker.getBoundingClientRect();
  expect(bounds.width).toBeGreaterThan(0);
  expect(bounds.height).toBeGreaterThan(0);
  expect(getComputedStyle(marker).backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(idle.querySelector('.selection-marker')).toBeNull();
});

it('uses a flat inline toolbar and gives zoom controls visible labels on hover', async () => {
  const { element } = mount();
  const bar = page.getByRole('group', { name: 'Workflow view' });
  await expect.element(bar).toHaveStyle({ boxShadow: 'none' });
  await button('Zoom in').hover();
  await expect.element(page.getByText('Zoom in', { exact: true })).toBeVisible();
  expect(view(element).querySelector('[part="view-controls"]')).toBe(bar.element());
});

it('S17 mirrors automatic step placement with the ports as direction changes', async () => {
  fixture.innerHTML = `
    <ki-workflow label="Urgent tickets" edges='[{"from":"ticket","to":"classify"}]'>
      <ki-workflow-node id="ticket" type="Trigger">New ticket</ki-workflow-node>
      <ki-workflow-node id="classify" type="Agent">Classify ticket</ki-workflow-node>
    </ki-workflow>`;
  const element = fixture.querySelector('ki-workflow');
  if (!element) throw new Error('Missing workflow');
  const gap = () =>
    centre(port(element, 'classify', 'input')).x - centre(port(element, 'ticket', 'output')).x;
  await expect.poll(gap).toBeGreaterThan(0);
  fixture.dir = 'rtl';
  try {
    await expect.poll(gap).toBeLessThan(0);
    await expect.poll(() => separation(element, false)).toBeLessThan(1);
    await expect.poll(() => separation(element, true)).toBeLessThan(1);
  } finally {
    fixture.removeAttribute('dir');
  }
});
