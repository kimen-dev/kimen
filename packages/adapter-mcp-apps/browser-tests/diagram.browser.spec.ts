import { renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it } from 'vitest';

import { createKimenSurfaceResource } from '../src/index.js';

let frame: HTMLIFrameElement | undefined;

afterEach(() => {
  frame?.remove();
  frame = undefined;
});

it('renders a guarded diagram as SVG with its provided heading and literal text', async () => {
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  frame.srcdoc = createKimenSurfaceResource('diagram').text;
  document.body.append(frame);
  await expect.poll(() => frame?.contentWindow?.customElements.get('ki-diagram')).toBeDefined();

  const doc = frame.contentDocument;
  if (!doc) throw new Error('MCP Apps frame has no document');
  const surface = doc.createElement('main');
  doc.body.append(surface);
  const props = {
    heading: 'Order lifecycle',
    description: 'An order is checked before shipping.',
    source: 'flowchart TD\nA[<image href=/x>] --> B[Ship]',
  };
  const rendered = renderUiSpec(
    { version: 1, root: { component: 'ki-diagram', props } },
    { surface },
  );
  expect(rendered.ok).toBe(true);

  const image = () =>
    surface.querySelector('ki-diagram')?.shadowRoot?.querySelector('svg[role="img"]');
  await expect.poll(() => image()?.querySelector('title')?.textContent).toBe(props.heading);
  expect(image()?.querySelector('desc')?.textContent).toBe(props.description);
  expect(image()?.textContent).toContain('<image href=/x>');
  expect(image()?.querySelector('image')).toBeNull();
});
