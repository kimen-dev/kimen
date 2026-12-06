// @spec:314-consumer-agent-discovery
import { chromium, firefox, webkit } from 'playwright-core';
import { expect, it } from 'vitest';

import { verifyPackedAgentExample } from '../scripts/check-consumer-example.mjs';

const selected = process.env['KIMEN_MCP_APPS_BROWSER_ENGINE'];
const engine = selected === 'webkit' ? webkit : selected === 'firefox' ? firefox : chromium;

it('S2: the document served by the packed agent server renders both discovered tags', async () => {
  const { document, results } = await verifyPackedAgentExample();
  const browser = await engine.launch({ headless: true });
  try {
    const page = await browser.newPage();
    const origin = 'https://kimen-test.invalid/';
    await page.route(origin, (route) =>
      route.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }),
    );
    await page.goto(origin);
    // Firefox refuses any navigation while offline, even a fulfilled route.
    // Cut the network once the host page is up: the View still loads offline.
    await page.context().setOffline(true);
    await page.evaluate(async (html) => {
      const frame = window.document.createElement('iframe');
      frame.setAttribute('sandbox', 'allow-scripts allow-same-origin');
      frame.srcdoc = html;
      await new Promise<void>((resolve) => {
        const handshake = (event: MessageEvent<{ id?: number | string; method?: string }>) => {
          const view = frame.contentWindow;
          if (!view || event.source !== view || event.origin !== location.origin) return;
          if (event.data.method === 'ui/initialize') {
            view.postMessage(
              {
                jsonrpc: '2.0',
                id: event.data.id,
                result: {
                  protocolVersion: '2026-01-26',
                  hostCapabilities: {},
                  hostContext: {},
                  hostInfo: { name: 'browser-test', version: '1.0.0' },
                },
              },
              location.origin,
            );
          } else if (event.data.method === 'ui/notifications/initialized') {
            window.removeEventListener('message', handshake);
            resolve();
          }
        };
        window.addEventListener('message', handshake);
        window.document.body.append(frame);
      });
    }, document);
    const frame = page.frameLocator('iframe');
    for (const [index, selector, text] of [
      [0, 'example-status output', 'Ready to ship'],
      [1, 'ki-badge', 'Verified'],
    ] as const) {
      await page.locator('iframe').evaluate((element, payload) => {
        const view = (element as HTMLIFrameElement).contentWindow;
        view?.postMessage(
          { jsonrpc: '2.0', method: 'ui/notifications/tool-result', params: payload },
          location.origin,
        );
      }, results[index]);
      const mounted = frame.locator(selector);
      await mounted.waitFor({ state: 'visible' });
      expect(await mounted.textContent()).toBe(text);
    }
  } finally {
    await browser.close();
  }
});
