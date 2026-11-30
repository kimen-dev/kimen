// @spec:253-ki-diagram
import { renderUiSpec } from '@kimen/catalog';
import { afterEach, expect, it } from 'vitest';
import { userEvent } from 'vitest/browser';

import { createKimenSurfaceResource } from '../src/index.js';
import { initializeResult, toolResult } from '../tests/spec-messages.js';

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

it.each([true, false])(
  'S13 S14: exposes host delivery only with download support (%s)',
  async (supported) => {
    const outbound: Record<string, unknown>[] = [];
    const origin = window.location.origin;
    const receive = (event: MessageEvent<Record<string, unknown> | null>): void => {
      if (event.origin !== origin || event.source !== frame?.contentWindow) {
        return;
      }
      if (event.data?.['jsonrpc'] === '2.0') outbound.push(event.data);
    };
    window.addEventListener('message', receive);
    try {
      frame = document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      frame.srcdoc = createKimenSurfaceResource('diagram').text;
      document.body.append(frame);
      const host = frame.contentWindow;
      if (!host) throw new Error('Missing MCP Apps frame window');

      const request = (method: string) => outbound.find((message) => message['method'] === method);
      await expect.poll(() => request('ui/initialize')).toBeDefined();
      host.postMessage(
        initializeResult(1, undefined, {}, supported ? { downloadFile: {} } : {}),
        origin,
      );
      await expect.poll(() => request('ui/notifications/initialized')).toBeDefined();
      host.postMessage(
        toolResult({
          version: 1,
          root: {
            component: 'ki-diagram',
            props: {
              heading: 'Order lifecycle',
              description: 'An order is checked before shipping.',
              source: 'flowchart TD\nA[Check] --> B[Ship]',
              view: 'source',
            },
          },
        }),
        origin,
      );

      const diagram = () => frame?.contentDocument?.querySelector('ki-diagram')?.shadowRoot;
      await expect
        .poll(() =>
          diagram()?.querySelector('ki-code-block')?.shadowRoot?.querySelector('ki-copy-button'),
        )
        .toBeTruthy();
      const download = diagram()?.querySelector('ki-button');
      if (!supported) {
        expect(download).toBeNull();
        expect(request('ui/download-file')).toBeUndefined();
        return;
      }
      const button = download?.shadowRoot?.querySelector('button');
      if (!button) throw new Error('The host supports saving, but the download control is absent');
      button.focus();
      await userEvent.keyboard('{Enter}');
      await expect
        .poll(() => request('ui/download-file'))
        .toMatchObject({
          params: {
            contents: [
              {
                type: 'resource',
                resource: {
                  uri: 'file:///diagram.svg',
                  mimeType: 'image/svg+xml',
                },
              },
            ],
          },
        });
      const payload = request('ui/download-file')?.['params'] as {
        contents: [{ resource: { text: string } }];
      };
      expect(payload.contents[0].resource.text).toContain('<title>Order lifecycle</title>');
      expect(outbound.filter((message) => message['method'] === 'ui/download-file')).toHaveLength(
        1,
      );
    } finally {
      window.removeEventListener('message', receive);
    }
  },
);
