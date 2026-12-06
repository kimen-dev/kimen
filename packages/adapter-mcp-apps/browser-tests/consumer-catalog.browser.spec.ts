// @spec:312-consumer-mcp-apps-catalog
import { afterEach, expect, inject, it } from 'vitest';

import { parseJsonRpcMessage } from '../src/protocol.js';
import { initializeResult, toolResult } from '../tests/spec-messages.js';

declare module 'vitest' {
  export interface ProvidedContext {
    consumerDocument: string;
  }
}

const frames: HTMLIFrameElement[] = [];

afterEach(() => {
  for (const frame of frames.splice(0)) frame.remove();
});

async function embedPackedConsumer() {
  const iframe = document.createElement('iframe');
  iframe.title = 'Packed order status view';
  iframe.setAttribute('sandbox', 'allow-scripts allow-same-origin');
  iframe.srcdoc = inject('consumerDocument');
  const controller = new AbortController();
  const origin = window.location.origin;
  const ready = new Promise<void>((resolve) => {
    window.addEventListener(
      'message',
      (event: MessageEvent) => {
        const view = iframe.contentWindow;
        if (view === null || event.source !== view || event.origin !== origin) return;
        const message = parseJsonRpcMessage(event.data);
        if (message?.kind === 'request' && message.method === 'ui/initialize') {
          view.postMessage(initializeResult(message.id), origin);
        }
        if (message?.kind === 'notification' && message.method === 'ui/notifications/initialized') {
          resolve();
        }
      },
      { signal: controller.signal },
    );
  });
  document.body.append(iframe);
  frames.push(iframe);
  try {
    await ready;
  } finally {
    controller.abort();
  }
  const view = iframe.contentWindow;
  if (view === null || iframe.contentDocument === null)
    throw new Error('Missing packed consumer View');
  const doc = iframe.contentDocument;
  let pingId = 100;
  const deliver = (spec: unknown, update?: unknown) => {
    const id = pingId++;
    return new Promise<void>((resolve) => {
      const heard = (event: MessageEvent) => {
        if (event.source !== view || event.origin !== origin) return;
        const message = parseJsonRpcMessage(event.data);
        if (message?.kind !== 'result' || message.id !== id) return;
        window.removeEventListener('message', heard);
        resolve();
      };
      window.addEventListener('message', heard);
      view.postMessage(toolResult(spec, 'Current order status', update), origin);
      view.postMessage({ jsonrpc: '2.0', method: 'ping', id }, origin);
    });
  };
  return { deliver, doc, view };
}

const spec = (label: string) => ({
  root: { component: 'example-status', id: 'status', props: { label } },
  version: 1,
});

it('S1 S2 S3 S4 renders the packed consumer tag and preserves it when a complete spec or batch is refused', async () => {
  const { deliver, doc, view } = await embedPackedConsumer();
  await deliver(spec('Ready'));
  const ready = doc.querySelector('example-status');
  expect(ready?.querySelector('output')?.textContent).toBe('Ready');
  if (ready === null) throw new Error('Missing example-status');
  expect(view.getComputedStyle(ready).display).toBe('block');
  expect(view.getComputedStyle(ready).paddingBlockStart).not.toBe('0px');

  await deliver({ root: { component: 'ki-button' }, version: 1 });
  expect(doc.querySelector('ki-button')).toBeNull();
  expect(doc.querySelector('example-status')).toBe(ready);

  await deliver(spec('Shipped'), {
    baseRevision: 1,
    batch: {
      ops: [{ id: 'status', op: 'set', props: { destination: 'https://outside.example/order' } }],
    },
  });
  expect(ready.hasAttribute('destination')).toBe(false);
  expect(ready.textContent).toBe('Ready');
  expect(doc.querySelector('example-status')).toBe(ready);

  await deliver(spec('Shipped'), {
    baseRevision: 1,
    batch: { ops: [{ id: 'status', op: 'set', props: { label: 'Shipped' } }] },
  });
  expect(doc.querySelector('example-status')).toBe(ready);
  expect(ready.querySelector('output')?.textContent).toBe('Shipped');
});
