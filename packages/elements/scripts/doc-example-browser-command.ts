import { setTimeout as wait } from 'node:timers/promises';
import { fileURLToPath } from 'node:url';
import { createFragment, serializeNodeToHtml } from '@stencil/core/mock-doc';
import { defineBrowserCommand } from '@vitest/browser-playwright';
import type { Route } from 'playwright';
import type { ExampleLocation } from '../browser-tests/axe-known-findings.ts';
import type { ExampleAudit, ExpectedExampleGlyph } from '../browser-tests/doc-example-command.d.ts';
import { exampleContainer } from '../browser-tests/doc-example-markup.ts';
import type { PaintClip } from '../browser-tests/doc-example-command.d.ts';
import { capturePaint } from './paint-browser-command.ts';

// Vite serves Animation builds outside the Elements root through its filesystem mount.
const animationRuntime = new URL('../../animation/dist/components/', import.meta.url).pathname;
const animationRuntimePrefixes = [`/@fs${animationRuntime}`, `/@fs/${animationRuntime}`];
const startupPath = '/__kimen_doc_example_startup__.js';
type ExampleWindow = Window & { kimenDocExampleAudit?: ExampleAudit };

// Inline example setup runs as a native module in the standalone page.
// Map public entry names to Vite-served package builds for its bare imports.
const consumerImports = {
  '@kimen/catalog': `/@fs${new URL('../../catalog/dist/index.js', import.meta.url).pathname}`,
  '@kimen/emitter': `/@fs${new URL('../../emitter/dist/index.js', import.meta.url).pathname}`,
  '@kimen/emitter/compact': `/@fs${new URL('../../emitter/dist/compact.js', import.meta.url).pathname}`,
  '@kimen/emitter/prompt': `/@fs${new URL('../../emitter/dist/prop-aware-prompt.js', import.meta.url).pathname}`,
};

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
  [
    startupPath,
    {
      contentType: 'text/javascript',
      path: fileURLToPath(new URL('./doc-example-startup.js', import.meta.url)),
    },
  ],
  // Image, avatar, card, carousel, empty state and lightbox examples use illustrative URLs.
  ...[
    '/images/coast-thumb.webp',
    '/images/coast.webp',
    '/images/dunes.webp',
    '/images/empty-inbox.svg',
    '/avatar.png',
    '/avatars/ana.png',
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

export const auditDocExample = defineBrowserCommand(
  async (
    { page },
    html: string,
    setup?: string,
    expectedGlyph?: ExpectedExampleGlyph,
    location?: ExampleLocation,
    mode?: 'standalone',
  ) => {
    const fragment = createFragment(html);
    const inlineModules = new Map<string, string>();
    const modules = [...fragment.querySelectorAll('script')]
      .filter((script) => script.getAttribute('type')?.toLowerCase() === 'module')
      .map((script, index) => {
        const source = script.getAttribute('src');
        if (source !== null) return source;
        const pathname = `/__kimen_doc_example_module_${String(index)}.js`;
        inlineModules.set(pathname, script.textContent ?? '');
        script.setAttribute('src', pathname);
        script.textContent = '';
        return pathname;
      });
    const markup = inlineModules.size ? serializeNodeToHtml(fragment) : html;
    const setupPath = '/__kimen_doc_example_setup__.js';
    if (setup) inlineModules.set(setupPath, setup);
    const body =
      exampleContainer(fragment) === 'main'
        ? `<main id="kimen-doc-example">${markup}</main>`
        : `<div id="kimen-doc-example">${markup}</div>`;
    const browser = page.context().browser();
    if (!browser) throw new Error('The example audit requires a Playwright browser');
    // Playwright's clock is shared by every page in its context. Give the
    // example its own clock so advancing it cannot affect another spec.
    const viewport = page.viewportSize();
    const context = await browser.newContext(viewport ? { viewport } : {});
    const example = await context.newPage();
    const url = new URL('/__kimen_doc_example__.html', page.url());
    const viteClientUrl = new URL('/@vite/client', url);
    const issues: string[] = [];
    example.on('pageerror', (error) => issues.push(`Page error: ${error.message}`));
    example.on('console', (message) => {
      if (message.type() !== 'error') return;
      const source = message.location().url.split('?')[0];
      const error = message.text();
      if (
        source === viteClientUrl.href &&
        (error.startsWith('[vite] failed to connect to websocket') ||
          error.startsWith('WebSocket connection to '))
      )
        return;
      issues.push(`Console error: ${error}`);
    });
    try {
      await example.clock.install();
      await example.exposeFunction('kimenCaptureLabelPaint', (clip: PaintClip, scale?: number) =>
        capturePaint(example, clip, scale),
      );
      // Pass the authored source as data for the second, inert markup parse.
      await example.addInitScript(
        (input) => {
          if (window === window.top) Object.assign(window, { kimenDocExampleInput: input });
        },
        {
          html,
          modules,
          setupPath: setup ? setupPath : undefined,
          location,
          standalone: mode === 'standalone',
          animationRuntimePrefixes,
        },
      );
      await example.route(
        (request) =>
          request.origin !== url.origin ||
          stubs.has(request.pathname) ||
          inlineModules.has(request.pathname),
        async (route) => {
          const request = new URL(route.request().url());
          const module = request.origin === url.origin && inlineModules.get(request.pathname);
          if (typeof module === 'string') {
            await route.fulfill({ contentType: 'text/javascript', body: module });
            return;
          }
          const stub = request.origin === url.origin && stubs.get(request.pathname);
          if (stub) await route.fulfill(stub);
          else {
            issues.push(`Unexpected external request: ${request.href}`);
            await route.abort();
          }
        },
      );
      await example.route(
        (request) => request.origin === url.origin && request.pathname === viteClientUrl.pathname,
        async (route) => {
          // Keep the Vite client exports used by transformed modules and CSS. The isolated
          // document is disposable, and Chromium blocks its live-reload socket.
          const response = await route.fetch();
          const client = await response.text();
          await route.fulfill({
            status: response.status(),
            contentType: 'text/javascript',
            body: client.replaceAll('transport.connect(createHMRHandler(handleMessage));', ''),
          });
        },
      );
      await example.route(url.href, (route) =>
        route.fulfill({
          contentType: 'text/html',
          body: `<!doctype html><html lang="en" data-ki-color-scheme="light">
          <head><meta charset="utf-8"><title>Kimen usage example</title><link rel="icon" href="data:,">
            <script src="${startupPath}"></script>
            <script>
              // The standalone document needs native imports, without the Vitest runner's mocks.
              // Vitest passes computed specifiers separately from their import callbacks.
              globalThis.__vitest_browser_runner__ = { wrapDynamicImport: (load, specifier) => load(specifier) };
            </script>
            <script type="importmap">
              ${JSON.stringify({
                imports: {
                  '@kimen/elements/icons/bell': '/icons/bell.js',
                  '@kimen/elements/icons/circle-check': '/icons/circle-check.js',
                  '@kimen/elements/icons/triangle-alert': '/icons/triangle-alert.js',
                  '@kimen/elements/ki-button': '/dist/components/ki-button.js',
                  '@kimen/elements/ki-icon': '/dist/components/ki-icon.js',
                  '@kimen/elements/ki-link': '/dist/components/ki-link.js',
                  // Vite serves these sheets through the Elements workspace dependency.
                  '@kimen/tokens/css/core': '/node_modules/@kimen/tokens/dist/css/core.css?import',
                  '@kimen/tokens/css/ki-button':
                    '/node_modules/@kimen/tokens/dist/css/ki-button.css?import',
                  '@kimen/tokens/css/ki-link':
                    '/node_modules/@kimen/tokens/dist/css/ki-link.css?import',
                  '@kimen/tokens/css/base': '/node_modules/@kimen/tokens/dist/css/base.css?import',
                  ...consumerImports,
                },
              }).replaceAll('<', '\\u003c')}
            </script>
            <script type="module">
              import { auditExample } from '/browser-tests/doc-example-fixture.ts';
              window.kimenDocExampleAudit = auditExample(window.kimenDocExampleInput);
            </script>
          </head>
          <body>${body}</body></html>`,
        }),
      );
      // The parser executes the original classic and module scripts, as it does in Demo.astro.
      await example.goto(url.href, { timeout: 10_000 });
      // Await the page's promise directly so runner polling cannot appear in its timer stack.
      const deadline = new AbortController();
      const findings = await Promise.race([
        (async () => {
          const remaining = await example.evaluate(
            () => (window as ExampleWindow).kimenDocExampleAudit?.ready,
          );
          // runFor fires every tick in order. fastForward fires a recurring
          // timer at most once and would miss exactly the error we audit.
          if (remaining) {
            try {
              await example.clock.runFor(remaining);
            } catch (error) {
              // Playwright drains the window before raising its first timer error.
              const message = error instanceof Error ? error.message : String(error);
              issues.push(`Page error: ${message.replace(/^page\.clock\.runFor:\s*/u, '')}`);
            }
          }
          return example.evaluate(() => (window as ExampleWindow).kimenDocExampleAudit?.finish());
        })(),
        wait(10_000, undefined, { signal: deadline.signal }),
      ]).finally(() => deadline.abort());
      if (!findings) throw new Error('The example audit did not return a result');
      issues.push(...findings);
      if (expectedGlyph) {
        const { label, name } = expectedGlyph;
        const icon = name
          ? example
              .locator('ki-icon-button')
              .filter({
                has: example.getByRole('button', { name: label, exact: true }),
              })
              .locator(`ki-icon[name=${JSON.stringify(name)}]`)
          : example.getByRole('img', { name: label, exact: true });
        if (!(await icon.locator('svg:has(path)').isVisible())) {
          issues.push(`Missing visible glyph labelled "${label}"`);
        }
      }
    } catch (error) {
      issues.push(error instanceof Error ? error.message : String(error));
    } finally {
      await context.close();
    }
    return [...new Set(issues)];
  },
);
