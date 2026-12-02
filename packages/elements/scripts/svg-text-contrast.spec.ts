// @spec:275-animation-agent-tools
import { afterEach, beforeEach, expect, it, vi } from 'vitest';

import { svgTextMeasurement } from '../browser-tests/contracts.js';

const ink = 'rgb(24, 22, 19)';
const white = 'rgb(255, 255, 255)';

function card(fill: string, { coversLabel = true, fillOpacity = '1' } = {}) {
  const plainStyle = {
    backgroundColor: 'transparent',
    backgroundImage: 'none',
    fillOpacity: '1',
    filter: 'none',
    fontSize: '16px',
    fontWeight: '600',
    mixBlendMode: 'normal',
    opacity: '1',
    transform: 'none',
    visibility: 'visible',
  };
  const root = {
    assignedSlot: null,
    parentElement: null,
    getRootNode: () => ({}),
    style: { ...plainStyle, backgroundColor: white },
  };
  const label = {
    assignedSlot: null,
    childElementCount: 0,
    parentElement: root,
    localName: 'text',
    getRootNode: () => ({}),
    getAttribute: () => null,
    getBBox: () => ({ x: 150, y: 138, width: 40, height: 18 }),
    textContent: 'Cart',
    style: { ...plainStyle, fill: ink },
  };
  const box = {
    assignedSlot: null,
    parentElement: root,
    nextElementSibling: label,
    isPointInFill: () => coversLabel,
    isPointInStroke: () => false,
    style: { ...plainStyle, fill, fillOpacity },
  };
  return {
    label: label as unknown as SVGTextElement,
    box: box as unknown as SVGRectElement,
  };
}

beforeEach(() => {
  vi.stubGlobal('ShadowRoot', vi.fn());
  vi.stubGlobal('getComputedStyle', (element: { style: unknown }) => element.style);
});
afterEach(() => {
  vi.unstubAllGlobals();
});

it('S10 checks the SVG label against its card instead of the stage behind it', () => {
  const good = card(white);
  expect(svgTextMeasurement(good.label, good.box).ratio).toBeGreaterThanOrEqual(4.5);
  const low = card(ink);
  expect(svgTextMeasurement(low.label, low.box).ratio).toBe(1);
});

it('S10 rejects an SVG backdrop that does not cover the label or is translucent', () => {
  for (const fixture of [
    card(white, { coversLabel: false }),
    card(white, { fillOpacity: '0.5' }),
  ]) {
    expect(svgTextMeasurement(fixture.label, fixture.box).ratio).toBeLessThan(4.5);
  }
});
