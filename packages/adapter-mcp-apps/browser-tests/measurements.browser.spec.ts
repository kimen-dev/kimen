// @spec:180-ki-chart
// @spec:244-ki-meter
import { renderUiSpec } from '@kimen/catalog';
import { afterEach, beforeEach, expect, it } from 'vitest';
import { createKimenSurfaceResource } from '../src/index.js';

let frame: HTMLIFrameElement;
let surface: HTMLElement;

beforeEach(async () => {
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  frame.srcdoc = createKimenSurfaceResource('measurements').text;
  document.body.append(frame);
  await expect.poll(() => Boolean(frame.contentWindow?.customElements.get('ki-meter'))).toBe(true);
  const doc = frame.contentDocument;
  if (!doc) throw new Error('Surface document is unavailable');
  surface = doc.createElement('main');
  doc.body.replaceChildren(surface);
});

afterEach(() => {
  frame.remove();
});

const spec = (component: string, props: Record<string, unknown>) => ({
  version: 1,
  root: { component, props },
});

const grid = {
  heading: 'Service status',
  description: 'Search had an outage.',
  x: { field: 'day', type: 'ordinal' },
  y: { field: 'service', type: 'nominal' },
  data: { rows: [{ day: 'Tue', service: 'Search', status: 'down' }] },
};

it('S21 renders a tracker from a structured spec and rejects a tone outside its contract', async () => {
  const tracker = {
    ...grid,
    type: 'tracker',
    color: { field: 'status' },
    statuses: { down: { label: 'Outage', tone: 'danger' } },
  };
  expect(renderUiSpec(spec('ki-chart', tracker), { surface }).ok).toBe(true);
  await expect
    .poll(
      () => surface.firstElementChild?.shadowRoot?.querySelector('[part="legend"]')?.textContent,
    )
    .toContain('Outage');
  const invalid = { ...tracker, statuses: { down: { ...tracker.statuses.down, tone: 'info' } } };
  expect(renderUiSpec(spec('ki-chart', invalid), { surface }).ok).toBe(false);
});

it('S22 renders an allowed native destination and rejects one outside the host policy', async () => {
  const ranking = (url: string) =>
    spec('ki-chart', {
      ...grid,
      type: 'bar-list',
      y: { field: 'runs', type: 'quantitative' },
      'href-field': { field: 'url' },
      data: { rows: [{ day: 'Tue', runs: 18, url }] },
    });
  const href = 'https://docs.example/runs';
  const options = { surface, allowedUrlOrigins: ['https://docs.example'] };
  expect(renderUiSpec(ranking(href), options).ok).toBe(true);
  await expect
    .poll(() => surface.firstElementChild?.shadowRoot?.querySelector('a')?.href)
    .toBe(href);
  expect(renderUiSpec(ranking('https://outside.example/runs'), options).ok).toBe(false);
});

it('S7 renders a valid meter spec and rejects unsupported variants and threshold tones', async () => {
  const meter = {
    label: 'API quota',
    variant: 'gauge',
    value: 92,
    unit: '%',
    thresholds: [{ at: 90, tone: 'warning', status: 'Near limit' }],
  };
  expect(renderUiSpec(spec('ki-meter', meter), { surface }).ok).toBe(true);
  await expect
    .poll(() =>
      surface.firstElementChild?.shadowRoot
        ?.querySelector('[role="meter"]')
        ?.getAttribute('aria-valuetext'),
    )
    .toBe('92%, Near limit');
  expect(renderUiSpec(spec('ki-meter', { ...meter, variant: 'circular' }), { surface }).ok).toBe(
    false,
  );
  const invalid = { ...meter, thresholds: [{ ...meter.thresholds[0], tone: 'info' }] };
  expect(renderUiSpec(spec('ki-meter', invalid), { surface }).ok).toBe(false);
});
