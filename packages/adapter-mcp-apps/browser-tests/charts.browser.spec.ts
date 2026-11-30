import { renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it } from 'vitest';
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
