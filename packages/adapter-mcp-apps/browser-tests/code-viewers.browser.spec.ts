import { renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it } from 'vitest';
import { createKimenSurfaceResource } from '../src/index.js';

let frame: HTMLIFrameElement | undefined;

afterEach(() => {
  frame?.remove();
  frame = undefined;
});

it('renders markup as literal content through each registered viewer', async () => {
  const marker = '<img data-viewer-probe>';
  frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  frame.srcdoc = createKimenSurfaceResource('code-viewers').text;
  document.body.append(frame);
  await expect.poll(() => !!frame?.contentWindow?.customElements.get('ki-artifact')).toBe(true);
  const doc = frame.contentDocument;
  if (!doc) throw new Error('Missing surface document');
  const surface = doc.createElement('main');
  doc.body.append(surface);
  const entries = [
    { component: 'ki-json-viewer', props: { json: JSON.stringify({ value: marker }) } },
    { component: 'ki-file-tree', props: { 'files-json': JSON.stringify([{ path: marker }]) } },
    { component: 'ki-diff', props: { new: marker } },
    { component: 'ki-terminal', props: { command: 'build', output: marker } },
    { component: 'ki-artifact', props: { heading: 'Artifact', srcdoc: marker, view: 'code' } },
  ];
  const result = renderUiSpec(
    { version: 1, root: { component: 'ki-stack', slots: { '': entries } } },
    { surface },
  );
  expect(result.ok, JSON.stringify(result.diagnostics)).toBe(true);
  for (const { component } of entries) {
    const host = surface.querySelector(component);
    await expect.poll(() => host?.shadowRoot?.textContent).toContain(marker);
    expect(host?.shadowRoot?.querySelector('[data-viewer-probe]')).toBeNull();
  }
});
