// @spec:180-ki-chart
import { renderUiSpec, type ActionEvent } from '@kimen/catalog';
import { afterEach, expect, it, vi } from 'vitest';
import { userEvent } from 'vitest/browser';
import { createKimenSurfaceResource } from '../src/index.js';

const frames: HTMLIFrameElement[] = [];

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
});

it('renders structured chart and sparkline values through the guarded document', async () => {
  const frame = document.createElement('iframe');
  frame.style.inlineSize = '640px';
  frame.srcdoc = createKimenSurfaceResource('charts').text;
  frames.push(frame);
  document.body.append(frame);
  await expect.poll(() => Boolean(frame.contentWindow?.customElements.get('ki-chart'))).toBe(true);
  const doc = frame.contentDocument;
  if (!doc) throw new Error('Chart surface did not start');
  const surface = doc.createElement('main');
  doc.body.append(surface);
  const result = renderUiSpec(
    {
      version: 1,
      root: {
        component: 'ki-stack',
        slots: {
          '': [
            {
              component: 'ki-chart',
              props: {
                type: 'bar',
                heading: 'Runs per day',
                description: 'Thursday had the most runs.',
                data: {
                  rows: [
                    { day: 'Wed', runs: 1580 },
                    { day: 'Thu', runs: 2104 },
                  ],
                },
                x: { field: 'day', type: 'ordinal' },
                y: { field: 'runs', type: 'quantitative' },
              },
            },
            {
              component: 'ki-sparkline',
              props: { heading: 'Runs, last week', description: 'Runs rose.', values: [1, 2, 4] },
            },
          ],
        },
      },
    },
    { surface },
  );
  expect(result.ok).toBe(true);
  await expect
    .poll(() => surface.querySelector('ki-chart')?.shadowRoot?.querySelectorAll('path.bar').length)
    .toBe(2);
  await expect
    .poll(() =>
      surface
        .querySelector('ki-sparkline')
        ?.shadowRoot?.querySelector('[role="img"]')
        ?.getAttribute('aria-label'),
    )
    .toBe('Runs, last week');
});

it('S12 sends different selected data from a real chart in a guarded surface', async () => {
  const frame = document.createElement('iframe');
  frame.style.inlineSize = '640px';
  frame.srcdoc = createKimenSurfaceResource('charts').text;
  frames.push(frame);
  document.body.append(frame);
  await expect.poll(() => Boolean(frame.contentWindow?.customElements.get('ki-chart'))).toBe(true);
  const doc = frame.contentDocument;
  if (!doc) throw new Error('Chart surface did not start');
  const surface = doc.createElement('main');
  doc.body.append(surface);
  const received = vi.fn<(action: ActionEvent) => void>();
  const result = renderUiSpec(
    {
      version: 1,
      actions: ['inspect'],
      root: {
        component: 'ki-chart',
        action: 'inspect',
        props: {
          type: 'bar',
          heading: 'Runs per day',
          description: 'Thursday had the most runs.',
          data: {
            rows: [
              { day: 'Mon', team: 'A', runs: 1250 },
              { day: 'Thu', team: 'B', runs: 2104 },
            ],
          },
          x: { field: 'day', type: 'ordinal' },
          y: { field: 'runs', type: 'quantitative' },
          color: { field: 'team' },
        },
      },
    },
    { surface, onAction: received, allowedUrlOrigins: [] },
  );
  expect(result.ok).toBe(true);
  const root = surface.querySelector('ki-chart')?.shadowRoot;
  await expect
    .poll(() => surface.querySelector('ki-chart')?.shadowRoot?.querySelectorAll('path.bar').length)
    .toBe(2);
  const plot = (root ?? surface.querySelector('ki-chart')?.shadowRoot)?.querySelector<HTMLElement>(
    '[part="plot"]',
  );
  plot?.focus();
  await userEvent.keyboard('{Home}{Enter}{End}{Enter}');
  expect(received.mock.calls.map(([action]) => action.data)).toEqual([
    expect.objectContaining({ category: 'Mon', series: 'A', value: 1250 }),
    expect.objectContaining({ category: 'Thu', series: 'B', value: 2104 }),
  ]);
});
