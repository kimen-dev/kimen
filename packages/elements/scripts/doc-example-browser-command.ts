import { fileURLToPath } from 'node:url';
import { createFragment } from '@stencil/core/mock-doc';
import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { Route } from 'playwright';
import { exampleContainer } from '../browser-tests/doc-example-markup.ts';

const image = {
  contentType: 'image/png',
  path: fileURLToPath(new URL('../../../site/og-image.png', import.meta.url)),
};
const audio = {
  contentType: 'audio/wav',
  path: fileURLToPath(
    new URL('../src/components/ki-audio/fixtures/three-tones.wav', import.meta.url),
  ),
};
const video = {
  contentType: 'video/mp4',
  path: fileURLToPath(new URL('../../../site/component-preview.mp4', import.meta.url)),
};
const captions = {
  contentType: 'text/vtt',
  body: 'WEBVTT\n\n00:00.000 --> 00:01.000\nA sample recording.\n',
};

const stubs = new Map<string, NonNullable<Parameters<Route['fulfill']>[0]>>([
  // Image, avatar, card, carousel, empty state and lightbox examples use illustrative URLs.
  ...[
    '/images/coast-thumb.webp',
    '/images/coast.webp',
    '/images/dunes.webp',
    '/images/empty-inbox.svg',
    '/avatar.png',
    '/avatars/ana.png',
    '/telemetry.png',
    '/cover.jpg',
    '/hills.jpg',
    '/floor-plan.png',
    '/divider.svg',
    '/tour.jpg',
    '/walkthrough.jpg',
    '/workshop.jpg',
  ].map((path) => [path, image] as const),
  // Player examples refer to recordings and captions supplied by their host app.
  ...['/ep4.mp3', '/notas/7.mp3', '/media/meeting.mp3'].map((path) => [path, audio] as const),
  ...['/tour.webm', '/walkthrough.webm', '/walkthrough.mp4', '/workshop.mp4'].map(
    (path) => [path, video] as const,
  ),
  ...['/tour.en.vtt', '/walkthrough.en.vtt', '/workshop.en.vtt', '/media/meeting.vtt'].map(
    (path) => [path, captions] as const,
  ),
  // The button guide submits to its consumer's profile endpoint.
  ['/profile', { status: 204 }],
]);

export const auditDocExample = defineBrowserCommand(async ({ page }, html: string) => {
  const body =
    exampleContainer(createFragment(html)) === 'main'
      ? `<main id="kimen-doc-example">${html}</main>`
      : `<div id="kimen-doc-example">${html}</div>`;
  const example = await page.context().newPage();
  const url = new URL('/__kimen_doc_example__.html', page.url());
  const issues: string[] = [];
  example.on('pageerror', (error) => issues.push(`Page error: ${error.message}`));
  example.on('console', (message) => {
    if (message.type() === 'error') issues.push(`Console error: ${message.text()}`);
  });
  try {
    // Pass the authored source as data for the second, inert markup parse.
    await example.addInitScript((source) => {
      if (window === window.top) Object.assign(window, { kimenDocExampleMarkup: source });
    }, html);
    await example.route(
      (request) => request.origin !== url.origin || stubs.has(request.pathname),
      async (route) => {
        const request = new URL(route.request().url());
        const stub = request.origin === url.origin && stubs.get(request.pathname);
        if (stub) await route.fulfill(stub);
        else {
          issues.push(`Unexpected external request: ${request.href}`);
          await route.abort();
        }
      },
    );
    await example.route(url.href, (route) =>
      route.fulfill({
        contentType: 'text/html',
        body: `<!doctype html><html lang="en" data-ki-color-scheme="light">
          <head><meta charset="utf-8"><title>Kimen usage example</title><link rel="icon" href="data:,">
            <script>
              // The standalone document needs native imports, without the Vitest runner's mocks.
              globalThis.__vitest_browser_runner__ = { wrapDynamicImport: load => load() };
            </script>
            <script type="module">
              import { auditExample } from '/browser-tests/doc-example-fixture.ts';
              window.kimenDocExampleAudit = auditExample(window.kimenDocExampleMarkup);
            </script>
          </head>
          <body>${body}</body></html>`,
      }),
    );
    // The parser executes the original classic and module scripts, as it does in Demo.astro.
    await example.goto(url.href, { timeout: 10_000 });
    const findings = await example.evaluate(async () => {
      const audit = (window as Window & { kimenDocExampleAudit?: Promise<string[]> })
        .kimenDocExampleAudit;
      if (!audit) throw new Error('The example audit module did not load');
      return audit;
    });
    issues.push(...findings);
  } catch (error) {
    issues.push(error instanceof Error ? error.message : String(error));
  } finally {
    await example.close();
  }
  return issues;
});
