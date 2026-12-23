import { appendFileSync, existsSync, globSync, readFileSync, realpathSync } from 'node:fs';
import { createRequire } from 'node:module';
import { basename, join, relative } from 'node:path';
import { fileURLToPath } from 'node:url';

import { defineBrowserCommand, playwright } from '@vitest/browser-playwright';
import type { Page } from 'playwright';
import { browserLaunchOptions } from './scripts/browser-launch-options.mjs';
import { defineConfig } from 'vitest/config';

import { componentRegistrationPlugin } from './scripts/component-registration-plugin.mjs';
import { auditDocExample } from './scripts/doc-example-browser-command.ts';
import { followDocPagination } from './scripts/doc-pagination-browser-command.ts';
import { inspectCommittedSelectLanguage } from './scripts/select-blink-browser-command.ts';
import { holdBrowserRoute } from './scripts/held-browser-route.ts';
import { loaderBrowserPlugin } from './scripts/loader-browser-plugin.mjs';
import { measureThemeFonts } from './scripts/measure-theme-fonts.ts';
import { captureLabelPaint } from './scripts/paint-browser-command.ts';
import {
  type NativeControlProbe,
  nativeControlsWithoutJavaScript,
} from './scripts/native-controls-browser-command.ts';
import {
  ssrNativeForms,
  ssrRadioGroups,
  ssrScriptedActionContent,
} from './scripts/ssr-browser-forms.ts';
import { ssrSlotStyles } from './scripts/ssr-browser-slot-styles.ts';
import { siteAssetsPlugin } from './scripts/site-assets-plugin.mjs';
import {
  ssrBadgePilot,
  ssrAlertDismiss,
  ssrRatingUpgrade,
  ssrEarlyNativeControls,
  ssrBooleans,
  ssrOpenDialog,
  ssrDisabledCheckboxGroup,
  ssrScopedSelectValidity,
  ssrDateInvokers,
  ssrCalendarWeek,
  ssrExpandedTree,
  ssrVisibleInitialStates,
  ssrAnchoredOverlays,
  ssrFieldsets,
  ssrOpenDrawer,
  ssrTable,
  ssrTableVariants,
  ssrTextarea,
  ssrTranscript,
  ssrValidation,
  ssrCssExperiment,
  ssrForm,
  ssrNativeSubmit,
  ssrFixturePlugin,
  withIsolatedPage,
} from './scripts/ssr-browser-command.ts';

// The explicit .ts extension keeps this config importable by plain Node type
// stripping (scripts/tests/browser-gates.test.mjs loads it without a bundler).
import { coverageOptions, distSourceCoveragePlugin } from './vitest.coverage.config.ts';

// Real-browser suite (constitution Art. III: component suites never run in
// jsdom/mock-doc alone; Art. IV: engine baseline is verified, not declared).
// Every invocation runs exactly one validated engine. The local suite supplies
// Chromium; prerelease supplies one explicit matrix value per independent job.
const supportedBrowsers = ['chromium', 'firefox', 'webkit'] as const;
type SupportedBrowser = (typeof supportedBrowsers)[number];
const configuredBrowser = process.env['KIMEN_BROWSER_ENGINE'] ?? 'chromium';

if (!supportedBrowsers.some((browser) => browser === configuredBrowser)) {
  throw new Error(
    `KIMEN_BROWSER_ENGINE must be one of ${supportedBrowsers.join(', ')}; received ${configuredBrowser}`,
  );
}

const browser = configuredBrowser as SupportedBrowser;
const subdivisionChunk = /\/ki-date-picker\.subdivisions\d*\.js(?:\?|$)/u;
const subdivisionRetryChunk = /\/ki-date-picker\.subdivisions-retry\d*\.js(?:\?|$)/u;
type HeldBrowserRoute = Awaited<ReturnType<typeof holdBrowserRoute>>;
const subdivisionChunkHolds = new WeakMap<Page, HeldBrowserRoute>();
const pointerCapabilitySpec = 'browser-tests/pointer-capability.browser.spec.ts';
const lightboxTouchSpec = 'src/components/ki-lightbox/ki-lightbox.touch.browser.spec.ts';
const overlayArrowSpec = 'browser-tests/overlay-arrow-seam.browser.spec.ts';
const browserSpecPatterns = (suffix: string): string[] =>
  ['browser-tests', 'src/components/ki-*'].map(
    (directory) => `${directory}/**/${suffix}.browser.spec.{ts,tsx}`,
  );
// Specs that change the page's input device through CDP touch emulation. They
// share one isolated setup, never the ordinary light one: the pointer
// capability audit, the touch text size of fields (spec 048) and of sized
// fields (spec 050), and every component's `*.pointer` spec.
// A component's own input-device spec is named `<tag>.pointer.browser.spec.ts`
// and joins this setup by name, so new components never edit this list.
const crossEngineInputDeviceSpecs = [
  pointerCapabilitySpec,
  'src/components/ki-icon/ki-icon.browser.spec.ts',
];
const inputDeviceSpecs = [
  ...crossEngineInputDeviceSpecs,
  'src/components/ki-segment/ki-segment.browser.spec.ts',
  'browser-tests/touch-field-text.browser.spec.ts',
  'browser-tests/touch-size-field-text.browser.spec.ts',
  ...browserSpecPatterns('*.pointer'),
];
const visualSpecPatterns = [
  ...browserSpecPatterns('*.visual'),
  ...browserSpecPatterns('*.visual.*'),
];
const visualExcludes =
  process.platform !== 'linux' && !process.env['CI'] && process.env['KIMEN_RUN_VISUALS'] !== '1'
    ? visualSpecPatterns
    : [];
if (visualExcludes.length > 0) {
  const cwd = fileURLToPath(new URL('.', import.meta.url));
  const count = globSync(visualSpecPatterns, { cwd, withFileTypes: true }).filter((entry) =>
    entry.isFile(),
  ).length;
  console.warn(
    `VISUAL TESTS: visual specs run only on Linux: ${count} skipped. Set KIMEN_RUN_VISUALS=1 to run them locally.`,
  );
}

// The interaction media features (`hover`, `pointer`) are the only way to ask
// a page "can this device hover?", and Playwright's emulateMedia() does not
// carry them — they are set over CDP, which exists on Chromium alone. The
// session is kept alive per page on purpose: Chrome drops the overrides set
// through a session when that session detaches, so a detach-per-call would
// undo the emulation before the test could read it.
const cdpSessions = new WeakMap<object, Promise<{ send: CdpSend }>>();
const selectPositionImportPath =
  /\/(?:ki-select-managed-position|anchored-overlay-tracker)\.js(?:\?|$)/u;
const heldSelectPositionImports = new WeakMap<Page, HeldBrowserRoute>();
type CdpSend = (method: string, params: Record<string, unknown>) => Promise<unknown>;

const cacheRoot = process.env['KIMEN_WORKTREE_CACHE_ROOT'] ?? process.env['KIMEN_CACHE_ROOT'];
const cacheDir = cacheRoot ? join(cacheRoot, `vite/elements-browser-${browser}`) : undefined;
// Playwright's default headless Chromium selects a separate headless-shell
// binary. Selecting the installed `chromium` channel makes the executable that
// gates-browser verifies via the public executablePath() API the one launched.
const launchOptions = browserLaunchOptions(browser);
const provider = playwright(launchOptions && { launchOptions });

// Once Playwright has named an element through `aria-labelledby`, the Gecko
// build it ships segfaults its content process on the next read of that
// element's reflected `ariaLabelledByElements` getter, by the page or by
// Playwright. Playwright reads the cached getter from its own script world,
// and the cache it leaves behind breaks the read that follows. Page scripts
// reading the getter on their own never crash, so components keep
// `aria-labelledby`. The v0.1.0 release lost every Firefox file after
// ki-chip-group S8: its snapshot polls name a chip's remove button, and its
// axe scan then reads the same getter.
//
// Setting the attribute to its own value clears the cached getter, and the
// next read resolves the references afresh. On Firefox, each snapshot
// command does that in every frame and open shadow root before it returns
// (browser-tests/aria-snapshot-reflection). Vitest's own role locators name
// elements the same way, so a spec that reads the getter after a
// `getByRole(…, { name })` action needs the same reset.
async function dropGeckoLabelledByCache<T>(page: Page, read: () => Promise<T>): Promise<T> {
  if (browser !== 'firefox') {
    return read();
  }
  try {
    return await read();
  } finally {
    await Promise.all(
      page.frames().map((frame) =>
        frame.evaluate(() => {
          const reset = (root: Document | ShadowRoot): void => {
            for (const element of root.querySelectorAll('*')) {
              const references = element.getAttribute('aria-labelledby');
              if (references !== null) {
                element.setAttribute('aria-labelledby', references);
              }
              if (element.shadowRoot !== null) {
                reset(element.shadowRoot);
              }
            }
          };
          reset(document);
        }),
      ),
    );
  }
}

// A consumer's production build of the named components, from the package
// specifiers a consumer imports, minified and with the package's
// `sideEffects` declaration honoured. The bundler is the esbuild of the
// elements size gate, resolved as scripts/icon-modules.test.mjs resolves it.
// `honourSideEffects: false` makes esbuild ignore every side-effect
// annotation, so the bundle keeps whatever the unbundled modules execute: the
// reference a production bundle has to match.
const elementsRoot = fileURLToPath(new URL('.', import.meta.url));
interface BundleEntry {
  tag: string;
  packageName: 'elements' | 'animation';
}

async function bundleComponents(
  entries: readonly BundleEntry[],
  honourSideEffects: boolean,
): Promise<{ code: string; warnings: string[] }> {
  if (
    !entries.length ||
    entries.some(
      ({ tag, packageName }) =>
        !/^ki-[a-z0-9]+(?:-[a-z0-9]+)*$/u.test(tag) ||
        !['elements', 'animation'].includes(packageName),
    )
  )
    throw new Error('bundleComponents: expected package-owned ki-* entries');
  const require = createRequire(join(elementsRoot, 'package.json'));
  const preset = createRequire(require.resolve('@size-limit/preset-small-lib'));
  const sizeLimitEsbuild = createRequire(preset.resolve('@size-limit/esbuild'));
  // esbuild is not a dependency of this package, so its types are not either.
  const { build } = sizeLimitEsbuild('esbuild') as {
    build(options: Record<string, unknown>): Promise<{
      outputFiles?: { text: string }[];
      warnings: { id: string; text: string }[];
    }>;
  };
  const results = await Promise.all(
    ['elements', 'animation'].map(async (packageName) => {
      const tags = entries
        .filter((entry) => entry.packageName === packageName)
        .map(({ tag }) => tag);
      if (!tags.length) return { code: '', warnings: [] };
      const resolveDir = join(elementsRoot, '..', packageName);
      const result = await build({
        absWorkingDir: resolveDir,
        bundle: true,
        format: 'iife',
        ignoreAnnotations: !honourSideEffects,
        logLevel: 'silent',
        minify: true,
        platform: 'browser',
        stdin: {
          contents: [
            ...tags.map(
              (tag, index) =>
                `import { defineCustomElement as define${index} } from '@kimen/${packageName}/${tag}';`,
            ),
            ...tags.map((_, index) => `define${index}();`),
          ].join('\n'),
          loader: 'js',
          resolveDir,
          sourcefile: 'consumer-entry.js',
        },
        target: 'es2022',
        write: false,
      });
      return {
        code: result.outputFiles?.[0]?.text ?? '',
        warnings: result.warnings.map(({ id, text }) => `${id}: ${text}`),
      };
    }),
  );
  return {
    code: results.map(({ code }) => code).join('\n'),
    warnings: results.flatMap(({ warnings }) => warnings),
  };
}

const browserTestsDirectory = fileURLToPath(new URL('./browser-tests', import.meta.url));
const visualBaselinePath = (spec: string, name: string, engine: string, platform: string): string =>
  join(browserTestsDirectory, '__screenshots__', spec, `${name}-${engine}-${platform}.png`);

export const ssrFixtures = ssrFixturePlugin();

export default defineConfig({
  ...(cacheDir ? { cacheDir } : {}),
  plugins: [
    distSourceCoveragePlugin,
    componentRegistrationPlugin({ includeAnimation: true }),
    siteAssetsPlugin(),
    loaderBrowserPlugin(),
    ssrFixtures,
  ],
  optimizeDeps: {
    // dist/components imports @stencil/core/internal/client at runtime.
    // Pre-bundling it up front prevents the mid-run dependency discovery
    // reload ("Vite unexpectedly reloaded a test") that on a cold cache can
    // re-execute a failed test inside the same run and mask a genuine
    // failure (observed while validating the visual-regression harness).
    include: ['@stencil/core/internal/client'],
    // The catalog's ESM dependencies can load when a guide's setup runs.
    // Serve them directly so discovery cannot reload the browser mid-example.
    exclude: ['@kimen/catalog', 'zod'],
  },
  test: {
    name: `elements-browser-${browser}`,
    include: browserSpecPatterns('*'),
    // V8 coverage collection needs CDP, so it is only available on the
    // chromium engine (the ordinary local/PR engine, Art. III); the
    // firefox/webkit prerelease matrix runs never pass --coverage. Browser
    // specs import the built dist/components custom elements, so those are
    // the executed scripts that remap onto src. Every chunk counts, not only
    // ki-*.js: helpers shared between components and the glyph-prefixed
    // chunks of components that hold an icon map back to src too, and
    // leaving them out hid 7-8% of the functions from the weekly floor.
    coverage: coverageOptions(`elements-browser-${browser}`, ['dist/components/*.js']),
    browser: {
      enabled: true,
      headless: true,
      provider,
      screenshotFailures: false,
      expect: {
        toMatchScreenshot: {
          // Keep established Linux artifact paths when the spec lives beside its component.
          resolveScreenshotPath: ({ arg, browserName, platform, testFileName }) =>
            visualBaselinePath(testFileName, arg, browserName, platform),
        },
      },
      commands: {
        holdSelectPositionImport: defineBrowserCommand(async ({ page }) => {
          heldSelectPositionImports.set(
            page,
            await holdBrowserRoute(page, selectPositionImportPath),
          );
        }),
        selectPositionImportRequested: defineBrowserCommand(
          ({ page }) => heldSelectPositionImports.get(page)?.requested ?? false,
        ),
        waitForSelectPositionImport: defineBrowserCommand(async ({ page }) => {
          const hold = heldSelectPositionImports.get(page);
          if (!hold) throw new Error('The Select positioning request is not held');
          return await hold.started;
        }),
        releaseSelectPositionImport: defineBrowserCommand(async ({ page }) => {
          const hold = heldSelectPositionImports.get(page);
          heldSelectPositionImports.delete(page);
          await hold?.release();
        }),
        auditDocExample,
        followDocPagination,
        ssrBadgePilot,
        ssrAlertDismiss,
        ssrRatingUpgrade,
        ssrEarlyNativeControls,
        ssrBooleans,
        ssrOpenDialog,
        ssrDisabledCheckboxGroup,
        ssrScopedSelectValidity,
        ssrDateInvokers,
        ssrCalendarWeek,
        ssrExpandedTree,
        ssrVisibleInitialStates,
        ssrAnchoredOverlays,
        ssrFieldsets,
        ssrOpenDrawer,
        ssrTable,
        ssrTableVariants,
        ssrTextarea,
        ssrTranscript,
        ssrValidation,
        ssrCssExperiment,
        ssrForm,
        ssrNativeSubmit,
        prepareClipboardPaste: defineBrowserCommand(async ({ page }) => {
          await page.bringToFront();
          if (browser !== 'chromium') return false;
          await page.context().grantPermissions(['clipboard-read', 'clipboard-write'], {
            origin: new URL(page.url()).origin,
          });
          return true;
        }),
        pasteChromiumClipboard: defineBrowserCommand(async ({ page }) => {
          const session = await page.context().newCDPSession(page);
          const key = { code: 'KeyV', key: 'v', windowsVirtualKeyCode: 86 };
          try {
            await session.send('Input.dispatchKeyEvent', {
              ...key,
              type: 'rawKeyDown',
              commands: ['Paste'],
            });
            await session.send('Input.dispatchKeyEvent', { ...key, type: 'keyUp' });
          } finally {
            await session.detach();
          }
        }),
        textareaComposition: defineBrowserCommand(
          async ({ page }, text: string, commit = false) => {
            const session = await page.context().newCDPSession(page);
            try {
              if (commit) {
                await session.send('Input.insertText', { text });
              } else {
                await session.send('Input.imeSetComposition', {
                  text,
                  selectionStart: text.length,
                  selectionEnd: text.length,
                });
              }
            } finally {
              await session.detach();
            }
          },
        ),
        holdDatePickerSubdivisionChunk: defineBrowserCommand(
          async ({ page }, reject = false, retry = false) => {
            const pattern = retry ? subdivisionRetryChunk : subdivisionChunk;
            subdivisionChunkHolds.set(page, await holdBrowserRoute(page, pattern, reject));
          },
        ),
        datePickerSubdivisionChunkRequested: defineBrowserCommand(({ page }) => {
          return subdivisionChunkHolds.get(page)?.requested ?? false;
        }),
        waitForDatePickerSubdivisionChunk: defineBrowserCommand(async ({ page }) => {
          const hold = subdivisionChunkHolds.get(page);
          if (!hold) throw new Error('The date-picker subdivision request is not held');
          return await hold.started;
        }),
        releaseDatePickerSubdivisionChunk: defineBrowserCommand(async ({ page }) => {
          const hold = subdivisionChunkHolds.get(page);
          subdivisionChunkHolds.delete(page);
          await hold?.release();
        }),
        ssrNativeForms,
        ssrRadioGroups,
        ssrScriptedActionContent,
        ssrSlotStyles,
        downloadFromButton: defineBrowserCommand(async ({ page, iframe }, name: string) => {
          const button = iframe.getByRole('button', { name, exact: true });
          const [download] = await Promise.all([
            page.waitForEvent('download', { timeout: 5000 }),
            button.press('Enter'),
          ]);
          const path = await download.path();
          return { filename: download.suggestedFilename(), text: readFileSync(path, 'utf8') };
        }),
        followScriptFreeLink: defineBrowserCommand(
          async ({ page }, kind: 'catalog' | 'transcript' = 'catalog') => {
            const browser = page.context().browser();
            if (!browser) throw new Error('The script-free fixture needs a browser context');
            const context = await browser.newContext({ javaScriptEnabled: false });
            const url = 'https://kimen-script-free.test/';
            const isTranscript = kind === 'transcript';
            const tag = isTranscript ? 'ki-audio' : 'ki-link';
            const name = isTranscript ? 'Read the transcript' : 'Catalog contract';
            const markup = isTranscript
              ? `<ki-audio title="Interview" transcript-href="#wrong"><a href="#transcript" slot="transcript">${name}</a></ki-audio>`
              : `<ki-link style="--ki-link-fg: rgb(10, 20, 30); --ki-link-underline-thickness: 2px; --ki-link-underline-offset: 3px">
                <a href="#catalog">${name}</a>
              </ki-link>`;
            const cssPath = fileURLToPath(new URL('../tokens/dist/css/base.css', import.meta.url));
            try {
              await context.route(new URL('/base.css', url).href, (route) =>
                route.fulfill({ contentType: 'text/css', path: cssPath }),
              );
              await context.route(url, (route) =>
                route.fulfill({
                  contentType: 'text/html',
                  body: `<!doctype html><html lang="en"><title>Script-free navigation</title>
                  <link rel="stylesheet" href="/base.css">
                  <main>${markup}<section id="${kind}">Destination</section></main>
                  <script>customElements.define('${tag}', class extends HTMLElement {})</script>`,
                }),
              );
              const scriptFreePage = await context.newPage();
              await scriptFreePage.goto(url);
              const link = scriptFreePage.getByRole('link', { name });
              const paint = await link.evaluate((element) => {
                const style = getComputedStyle(element);
                return {
                  registered: element.parentElement?.matches(':defined'),
                  color: style.color,
                  underline: style.textDecorationLine,
                  thickness: style.textDecorationThickness,
                  offset: style.textUnderlineOffset,
                };
              });
              await link.click();
              await scriptFreePage.waitForURL(`${url}#${kind}`);
              return paint;
            } finally {
              await context.close();
            }
          },
        ),
        pressAndReleasePointer: defineBrowserCommand(
          async (
            { page, iframe },
            start: { x: number; y: number },
            end = start,
            whilePressed?: { key?: string; milliseconds?: number },
          ) => {
            const bounds = await iframe.owner().boundingBox();
            if (!bounds) throw new Error('Tester frame is not visible');
            await page.mouse.move(bounds.x + start.x, bounds.y + start.y);
            await page.mouse.down();
            try {
              await page.mouse.move(bounds.x + end.x, bounds.y + end.y, { steps: 8 });
              if (whilePressed?.key) await page.keyboard.press(whilePressed.key);
              if (whilePressed?.milliseconds) {
                await new Promise((resolve) => setTimeout(resolve, whilePressed.milliseconds));
              }
            } finally {
              await page.mouse.up();
            }
          },
        ),
        turnWheel: defineBrowserCommand(
          async ({ page, iframe }, x: number, y: number, deltaY: number) => {
            const bounds = await iframe.owner().boundingBox();
            if (!bounds) throw new Error('Tester frame is not visible');
            await page.mouse.move(bounds.x + x, bounds.y + y);
            await page.mouse.wheel(0, deltaY);
          },
        ),
        bundleComponents: defineBrowserCommand(
          async (_context, entries: readonly BundleEntry[], honourSideEffects: boolean) =>
            bundleComponents(entries, honourSideEffects),
        ),
        measureThemeFonts: defineBrowserCommand(
          async ({ page }, theme: 'onmars' | 'material3', withFonts: boolean) =>
            measureThemeFonts(page, theme, withFonts),
        ),
        captureLabelPaint,
        captureOverlayFixture: defineBrowserCommand(async ({ iframe }) => {
          const png = await iframe
            .locator('#overlay-arrow-fixture')
            .screenshot({ scale: 'device' });
          return png.toString('base64');
        }),
        // `null` restores the suite BASELINE (light — Playwright's context
        // default every spec was written against), not the host preference:
        // `emulateMedia({ colorScheme: null })` re-exposes the machine's
        // system scheme, so on a dark-mode host every reset turned the page
        // dark and whatever ran next read dark token values from a spec
        // that never asked for them.
        emulateColorScheme: defineBrowserCommand(
          async ({ page }, scheme: 'dark' | 'light' | null) => {
            await page.emulateMedia({ colorScheme: scheme ?? 'light' });
          },
        ),
        // Emulate a device with no hovering pointer (a touch screen), or lift
        // it. Returns false where CDP does not exist, so a spec can report the
        // engine it could not measure instead of skipping in silence.
        //
        // NOT Emulation.setEmulatedMedia: Chromium accepts `hover` and
        // `pointer` in its feature list and then ignores them — measured, the
        // page kept reporting `(hover: hover)`. The primary pointer type
        // follows touch emulation instead, and that does reach the iframe a
        // vitest spec runs inside. Mouse input is deliberately NOT re-emitted
        // as touch (setEmitTouchEventsForMouse stays off): a real touch screen
        // latches :hover on the tap, so the measurement has to be able to
        // deliver a hover to a device that says it cannot hover.
        emulateHoverCapability: defineBrowserCommand(
          async ({ page }, capability: 'hover' | 'none' | null) => {
            let session: { send: CdpSend };
            try {
              let pending = cdpSessions.get(page);
              if (pending === undefined) {
                pending = page.context().newCDPSession(page) as Promise<{ send: CdpSend }>;
                cdpSessions.set(page, pending);
              }
              session = await pending;
            } catch {
              cdpSessions.delete(page);
              return false;
            }
            await session.send(
              'Emulation.setTouchEmulationEnabled',
              capability === 'none' ? { enabled: true, maxTouchPoints: 5 } : { enabled: false },
            );
            return true;
          },
        ),
        tapWithCoarsePointer: defineBrowserCommand(async ({ page }, selector: string) => {
          const session = await cdpSessions.get(page);
          if (!session) throw new Error('Touch emulation must be enabled before tapping');
          for (const frame of page.frames()) {
            const target = frame.locator(selector);
            if ((await target.count()) === 0) continue;
            const bounds = await target.first().boundingBox();
            if (!bounds) throw new Error(`Touch target is not visible: ${selector}`);
            await session.send('Input.dispatchTouchEvent', {
              type: 'touchStart',
              touchPoints: [{ x: bounds.x + bounds.width / 2, y: bounds.y + bounds.height / 2 }],
            });
            await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            return;
          }
          throw new Error(`Touch target not found: ${selector}`);
        }),
        // A one-finger swipe toward the inline start: press near the end edge of
        // the target, move across 80% of its width and lift.
        //
        // NOT Input.synthesizeScrollGesture: on Aura (Linux) Chromium hands the
        // touches it synthesizes for DevTools straight to the view, past the
        // platform gesture recognizer. Measured in CI, the page saw touchstart
        // and touchend, no touchmove, and no scroll ever started; macOS routes the
        // same gesture differently and scrolls. Input.dispatchTouchEvent runs the
        // touches through the browser's own gesture detection on every platform,
        // the same path tapWithCoarsePointer relies on.
        swipeWithCoarsePointer: defineBrowserCommand(async ({ page }, selector: string) => {
          for (const frame of page.frames()) {
            const target = frame.locator(selector);
            if ((await target.count()) === 0) continue;
            // A touch outside the visible viewport is dropped, so bring the target
            // into view and keep the stroke inside the part of it the viewport shows.
            const element = target.first();
            await element.scrollIntoViewIfNeeded();
            const bounds = await element.boundingBox();
            if (!bounds) throw new Error(`Swipe target is not visible: ${selector}`);
            const viewport = page.viewportSize();
            const left = Math.max(bounds.x, 0);
            const right = Math.min(bounds.x + bounds.width, viewport?.width ?? Infinity);
            const top = Math.max(bounds.y, 0);
            const bottom = Math.min(bounds.y + bounds.height, viewport?.height ?? Infinity);
            const width = right - left;
            if (width <= 0 || bottom <= top) {
              throw new Error(`Swipe target is outside the viewport: ${selector}`);
            }
            const y = (top + bottom) / 2;
            const start = left + width * 0.9;
            const distance = width * 0.8;
            const steps = 12;
            const pause = (milliseconds: number): Promise<void> =>
              new Promise((resolve) => {
                setTimeout(resolve, milliseconds);
              });
            // The caller supplies the touch-capable page. Open a session for
            // its gesture independently of the hover emulation commands.
            const session = await page.context().newCDPSession(page);
            try {
              await session.send('Input.dispatchTouchEvent', {
                type: 'touchStart',
                touchPoints: [{ x: start, y }],
              });
              for (let step = 1; step <= steps; step += 1) {
                await pause(16);
                await session.send('Input.dispatchTouchEvent', {
                  type: 'touchMove',
                  touchPoints: [{ x: start - (distance * step) / steps, y }],
                });
              }
              // Rest the finger before lifting it: a release that still carries
              // velocity starts a fling, which could carry past the next position.
              await pause(200);
              await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
            } finally {
              await session.detach();
            }
            return;
          }
          throw new Error(`Swipe target not found: ${selector}`);
        }),
        // The real computed accessibility tree (Playwright's ariaSnapshot,
        // returned as a YAML role/name outline). Needed for roles set via
        // ElementInternals.role, which dom-accessibility-api (getByRole) and
        // axe-core cannot read — the only way to verify list OWNERSHIP rather
        // than reading back the value the component set.
        ariaSnapshot: defineBrowserCommand(async ({ page }, selector: string) => {
          // The test DOM lives in vitest's tester iframe, not the top page —
          // resolve the selector inside whichever frame actually contains it.
          for (const frame of page.frames()) {
            const locator = frame.locator(selector);
            if ((await locator.count()) > 0) {
              return dropGeckoLabelledByCache(page, () => locator.first().ariaSnapshot());
            }
          }
          throw new Error(`ariaSnapshot: no frame contains ${selector}`);
        }),
        // Same baseline rule as emulateColorScheme above: `null` restores
        // the suite baseline (no-preference — what every ungated spec was
        // written against), never the host preference. `emulateMedia({
        // reducedMotion: null })` re-exposes the machine's Reduce Motion
        // setting, so on a host with it enabled every reset stripped the
        // motion-gated rules out from under whatever spec ran next.
        emulateReducedMotion: defineBrowserCommand(
          async ({ page }, reducedMotion: 'reduce' | 'no-preference' | null) => {
            await page.emulateMedia({ reducedMotion: reducedMotion ?? 'no-preference' });
          },
        ),
        // A forced palette (Windows Contrast themes) as a media emulation.
        // Same baseline rule as emulateColorScheme above: `null` restores
        // the suite BASELINE (`none` — Playwright's context default, what
        // every other spec was written against), never the host preference.
        // `emulateMedia({ forcedColors: null })` re-exposes the machine's
        // own setting, so on a host with a contrast theme enabled every
        // reset would leave the specs that follow under the user's palette.
        emulateForcedColors: defineBrowserCommand(
          async ({ page }, forcedColors: 'active' | 'none' | null) => {
            await page.emulateMedia({ forcedColors: forcedColors ?? 'none' });
          },
        ),
        // `prefers-contrast` (specs 043/044). Same baseline rule as above:
        // `null` restores `no-preference`, never the host's own setting, so a
        // host with Increase Contrast on cannot leak into the specs that follow.
        // Returns false where the engine cannot emulate it, so a spec can say
        // which engine it could not measure instead of failing or passing for
        // a reason that has nothing to do with the component.
        emulateContrast: defineBrowserCommand(
          async ({ page }, contrast: 'more' | 'no-preference' | null) => {
            try {
              await page.emulateMedia({ contrast: contrast ?? 'no-preference' });
              return true;
            } catch {
              return false;
            }
          },
        ),
        // `prefers-reduced-transparency` (spec 044). Playwright's emulateMedia
        // does not carry it, so it goes over CDP, which exists on Chromium
        // alone; the command returns false elsewhere so a spec can say which
        // engine it could not measure. Same baseline rule: `null` restores
        // `no-preference`. The session is the long-lived one of
        // emulateHoverCapability, for the same detach reason.
        emulateReducedTransparency: defineBrowserCommand(
          async ({ page }, transparency: 'reduce' | 'no-preference' | null) => {
            let session: { send: CdpSend };
            try {
              let pending = cdpSessions.get(page);
              if (pending === undefined) {
                pending = page.context().newCDPSession(page) as Promise<{ send: CdpSend }>;
                cdpSessions.set(page, pending);
              }
              session = await pending;
            } catch {
              cdpSessions.delete(page);
              return false;
            }
            await session.send('Emulation.setEmulatedMedia', {
              features: [
                {
                  name: 'prefers-reduced-transparency',
                  value: transparency ?? 'no-preference',
                },
              ],
            });
            return true;
          },
        ),
        // The engine's own computed accessibility tree of the tester frame,
        // flattened: role, name, DESCRIPTION, invalid and live-region state
        // of every node the tree does not ignore, and for a live region the
        // text it holds (Chromium marks only the region root as live, and a
        // generic root has no name of its own). Playwright's ariaSnapshot
        // carries no description, and dom-accessibility-api resolves names
        // itself instead of reading what the engine exposes across shadow
        // roots (spec 042). CDP exists on Chromium alone: elsewhere this
        // returns null so a spec can report the engine it could not measure.
        accessibilityTree: defineBrowserCommand(async (context, languageNames: string[] = []) => {
          const { page, iframe } = context;
          if (browser !== 'chromium') {
            return null;
          }
          const owner = await iframe.owner().elementHandle({ timeout: 3000 });
          const tester = await owner.contentFrame();
          if (!tester) throw new Error('missing Chromium tester frame');
          const testerUrl = tester.url();
          const session = await page.context().newCDPSession(page);
          try {
            interface FrameTree {
              frame: { id: string; url: string };
              childFrames?: FrameTree[];
            }
            const find = (tree: FrameTree): string | undefined =>
              tree.frame.url === testerUrl
                ? tree.frame.id
                : (tree.childFrames ?? []).map(find).find((id) => id !== undefined);
            const { frameTree } = (await session.send('Page.getFrameTree')) as {
              frameTree: FrameTree;
            };
            const frameId = frameTree.childFrames?.map(find).find((id) => id !== undefined);
            if (frameId === undefined) throw new Error('missing Chromium tester frame');
            await session.send('Accessibility.enable');
            const { nodes } = (await session.send('Accessibility.getFullAXTree', {
              frameId,
            })) as {
              nodes: {
                nodeId: string;
                parentId?: string;
                childIds?: string[];
                ignored: boolean;
                role?: { value?: string };
                name?: { value?: string };
                value?: { value?: unknown };
                language?: { value?: unknown } | string;
                backendDOMNodeId?: number;
                description?: { value?: string };
                properties?: {
                  name: string;
                  value?: { value?: unknown; relatedNodes?: { backendDOMNodeId: number }[] };
                }[];
              }[];
            };
            const byId = new Map(nodes.map((node) => [node.nodeId, node]));
            const byBackendId = new Map(nodes.map((node) => [node.backendDOMNodeId, node.nodeId]));
            const ancestorsOf = (parentId?: string): string[] => {
              const ancestors: string[] = [];
              while (parentId !== undefined) {
                ancestors.push(parentId);
                parentId = byId.get(parentId)?.parentId;
              }
              return ancestors;
            };
            const textOf = (node: (typeof nodes)[number]): string =>
              node.role?.value === 'StaticText'
                ? (node.name?.value ?? '')
                : (node.childIds ?? [])
                    .map((id) => byId.get(id))
                    .filter((child) => child !== undefined)
                    .map(textOf)
                    .join('');
            const domLanguage = async (backendNodeId: number) => {
              const { object } = await session.send('DOM.resolveNode', { backendNodeId });
              if (!object.objectId) return null;
              const { result } = await session.send('Runtime.callFunctionOn', {
                objectId: object.objectId,
                returnByValue: true,
                functionDeclaration: `function () {
                let element = this instanceof Element ? this : this.parentElement;
                while (element) {
                  const language = element.closest('[lang]');
                  if (language) return language.getAttribute('lang');
                  const root = element.getRootNode();
                  element = root instanceof ShadowRoot ? root.host : null;
                }
                return null;
              }`,
              });
              return result.value as unknown;
            };
            return await Promise.all(
              nodes
                .filter((node) => !node.ignored)
                .map(async (node) => {
                  const axProperty = (name: string) =>
                    node.properties?.find((entry) => entry.name === name)?.value;
                  const property = (name: string): unknown => axProperty(name)?.value;
                  const relatedIds = (name: string): string[] =>
                    (axProperty(name)?.relatedNodes ?? [])
                      .map(({ backendDOMNodeId }) => byBackendId.get(backendDOMNodeId))
                      .filter((id) => id !== undefined);
                  const live = property('live') ?? null;
                  const parent = node.parentId === undefined ? undefined : byId.get(node.parentId);
                  const name = node.name?.value ?? '';
                  const language =
                    typeof node.language === 'string'
                      ? node.language
                      : (node.language?.value ?? property('language') ?? null);
                  return {
                    role: node.role?.value ?? '',
                    name,
                    ...(languageNames.includes(name)
                      ? {
                          nodeId: node.nodeId,
                          ancestors: ancestorsOf(node.parentId),
                          controls: relatedIds('controls'),
                          activeDescendants: relatedIds('activedescendant'),
                          language,
                          value: node.value?.value ?? null,
                          domLanguage:
                            node.backendDOMNodeId === undefined
                              ? null
                              : await domLanguage(node.backendDOMNodeId),
                        }
                      : {}),
                    parentRole: parent?.role?.value ?? '',
                    parentName: parent?.name?.value ?? '',
                    description: node.description?.value ?? '',
                    invalid: property('invalid') ?? 'false',
                    live,
                    text: live === null ? '' : textOf(node),
                    focused: property('focused') === true,
                    // Unavailable and still reachable: what a pending button
                    // exposes through aria-disabled (spec 046).
                    disabled: property('disabled') === true,
                    focusable: property('focusable') === true,
                    // A disclosure control's state, read from the engine rather
                    // than from the attribute the component may or may not set.
                    expanded: property('expanded') ?? null,
                  };
                }),
            );
          } finally {
            await session.detach();
          }
        }),
        inspectCommittedSelectLanguage: defineBrowserCommand(async ({ page }, css: string) =>
          browser === 'chromium' ? inspectCommittedSelectLanguage(page, css) : null,
        ),
        // Resolving the role and name reads the same getter as the snapshot.
        ariaSnapshotByRole: defineBrowserCommand(
          async ({ page }, role: Parameters<typeof page.getByRole>[0], name?: string) =>
            dropGeckoLabelledByCache(page, () =>
              page
                .locator('[data-vitest="true"]')
                .contentFrame()
                .getByRole(role, name === undefined ? undefined : { name })
                .ariaSnapshot({ timeout: 1000 }),
            ),
        ),
        // Two-step arming of the visual gate (see browser-tests/README.md):
        // the harness asks the server whether the versioned ARMED marker is
        // flipped, whether the platform baseline PNG for a capture exists,
        // and whether this run was launched with an explicit --update mode.
        // The filesystem checks must run server-side — the browser cannot
        // see __screenshots__/.
        visualGateStatus: defineBrowserCommand(async ({ project, testPath }, screenshotName) => {
          if (typeof screenshotName !== 'string' || testPath === undefined) {
            throw new TypeError('visualGateStatus requires a screenshot name and a test path');
          }
          const armedMarker = join(browserTestsDirectory, 'visual/ARMED');
          const baseline = visualBaselinePath(
            basename(testPath),
            screenshotName,
            project.config.browser.name,
            process.platform,
          );
          return {
            armed: readFileSync(armedMarker, 'utf8').trim() === 'true',
            baselineExists: existsSync(baseline),
            required: process.env['KIMEN_REQUIRE_RELEASE_VISUALS'] === '1',
            updateMode: project.serializedConfig.snapshotOptions.updateSnapshot,
          };
        }),
        recordVisualComparison: defineBrowserCommand(
          async ({ testPath }, name: string, status: 'passed' | 'failed' | 'not-run') => {
            const log = process.env['KIMEN_RELEASE_VISUAL_RECEIPTS'];
            if (!log || !testPath)
              throw new Error('Release visual receipt needs a log and spec path');
            const root = realpathSync(fileURLToPath(new URL('../../', import.meta.url)));
            const spec = relative(root, realpathSync(testPath));
            appendFileSync(log, `${JSON.stringify({ spec, name, status })}\n`);
          },
        ),
        installClock: defineBrowserCommand(async ({ page }) => {
          await page.clock.install();
        }),
        pauseClock: defineBrowserCommand(async ({ page }) => {
          const pausedAt = Date.now();
          await page.clock.setFixedTime(pausedAt);
          await page.clock.pauseAt(pausedAt);
          await page.clock.setSystemTime(pausedAt);
        }),
        fastForwardClock: defineBrowserCommand(async ({ page }, milliseconds: number) => {
          await page.clock.fastForward(milliseconds);
        }),
        // Visual captures must not inherit pointer position from earlier
        // functional specs in the same browser page: their userEvent clicks
        // leave the mouse wherever the last interaction happened, and a
        // pointer resting over a gallery control flips its :hover state
        // (the armed gate caught a stable 125/45px two-state drift on the
        // ki-input galleries). (0,0) reproduces the mint-run conditions
        // exactly — visual-baselines runs only visual specs, mouse untouched.
        resetPointer: defineBrowserCommand(async ({ page }) => {
          await page.mouse.move(0, 0);
        }),
        verifyDetailsTextSearch: defineBrowserCommand(
          async ({ page }, kind: 'ordinary' | 'marked') => {
            return withIsolatedPage(page, {}, async (searchPage) => {
              // Text directives require a top-level page. Firefox also exposes
              // the native search and reveal through window.find().
              const url = new URL('/browser-tests/fixtures/details-text-search.html', page.url());
              url.searchParams.set('answer', kind);
              await searchPage.goto(url.href);
              const answer = searchPage.locator('ki-details p');
              const output = searchPage.locator('output');
              await searchPage.locator('ki-details details summary').waitFor();
              const capability = await searchPage.evaluate(() => ({
                beforematch:
                  Object.hasOwn(window, 'onbeforematch') || 'onbeforematch' in document.body,
                directive: 'fragmentDirective' in document,
                find: typeof Reflect.get(window, 'find') === 'function',
              }));
              if (kind === 'marked' && !capability.beforematch)
                return { unsupported: 'The driver has no beforematch event' };
              const useFind = capability.find && (browser === 'firefox' || !capability.directive);
              if (!useFind && !capability.directive) {
                return { unsupported: 'The driver has no text fragment search API' };
              }
              const match = await answer.textContent();
              const initialOpen = await searchPage.locator('ki-details').getAttribute('open');
              const initialHidden = await answer.getAttribute('hidden');
              if (useFind) {
                const found = await searchPage.evaluate(
                  (text) => Reflect.get(window, 'find').call(window, text),
                  match,
                );
                if (!found) throw new Error('Native Find could not match the collapsed answer');
              } else {
                await searchPage.getByRole('link', { name: 'Find the answer by text' }).click();
              }
              await searchPage.waitForFunction(() => {
                const host = document.querySelector('ki-details');
                const answer = host?.querySelector('p');
                return host?.hasAttribute('open') && answer?.hasAttribute('hidden') === false;
              });
              await answer.waitFor({ state: 'visible' });
              return { match, initialOpen, initialHidden, evidence: await output.textContent() };
            });
          },
        ),
        nativeControlsWithoutJavaScript: defineBrowserCommand(
          ({ page }, css: string, markup: string, probe: NativeControlProbe) =>
            nativeControlsWithoutJavaScript(page, css, markup, probe),
        ),
        nativeAnchorWithoutJavaScript: defineBrowserCommand(async ({ page }, css: string) => {
          return withIsolatedPage(
            page,
            { javaScriptEnabled: false, colorScheme: 'light' },
            async (staticPage) => {
              await staticPage.setContent(`<!doctype html>
              <html lang="en"><title>Get started</title><style>${css}</style>
              <a href="#start" data-ki-button="primary">Start with your agents</a>
              <h1 id="start">Get started</h1>
              <script>document.querySelector('a').remove()</script></html>`);
              const link = staticPage.getByRole('link', { name: 'Start with your agents' });
              const appearance = await link.evaluate((element) => {
                const style = getComputedStyle(element);
                return [style.display, style.textDecorationLine, style.backgroundColor];
              });
              await link.click();
              return { appearance, destination: new URL(staticPage.url()).hash };
            },
          );
        }),
        setMousePressed: defineBrowserCommand(async ({ iframe, page }, selector: string | null) => {
          if (selector === null) {
            await page.mouse.up();
            return;
          }
          const bounds = await iframe.locator(selector).boundingBox();
          if (!bounds) throw new Error(`Mouse target is not visible: ${selector}`);
          await page.mouse.move(bounds.x + bounds.width / 2, bounds.y + bounds.height / 2);
          await page.mouse.down();
        }),
        resumeClock: defineBrowserCommand(async ({ page }) => {
          await page.clock.resume();
        }),
      },
      instances: [
        {
          browser,
          name: `${browser}-light`,
          exclude: [
            ...browserSpecPatterns('*.dark'),
            ...browserSpecPatterns('*.motion'),
            ...inputDeviceSpecs,
            overlayArrowSpec,
            lightboxTouchSpec,
            ...visualExcludes,
          ],
          // Files in one browser setup have isolated DOMs but share the
          // Playwright page's physical pointer, keyboard focus and CDP media
          // emulation. Run them sequentially inside that page; the three
          // independent setup pages still run in parallel with one another.
          fileParallelism: false,
        },
        {
          browser,
          name: `${browser}-dark`,
          include: browserSpecPatterns('*.dark'),
          ...(visualExcludes.length > 0 ? { exclude: visualExcludes } : {}),
          fileParallelism: false,
        },
        {
          browser,
          name: `${browser}-reduced-motion`,
          include: browserSpecPatterns('*.motion'),
          ...(visualExcludes.length > 0 ? { exclude: visualExcludes } : {}),
          fileParallelism: false,
        },
        {
          browser,
          name: `${browser}-pointer-capability`,
          // This audit mutates the page-level input device through CDP. On
          // headless Linux, disabling touch emulation does not reliably
          // restore the page's original hover capability, so it must not
          // share a project/page with ordinary hover behavior contracts.
          include: browser === 'chromium' ? inputDeviceSpecs : crossEngineInputDeviceSpecs,
          fileParallelism: false,
        },
        {
          browser,
          name: `${browser}-lightbox-touch`,
          include: [lightboxTouchSpec],
          provider: playwright({
            ...(launchOptions && { launchOptions }),
            contextOptions: { hasTouch: true },
          }),
          fileParallelism: false,
        },
        // Rasterize the seam at actual device scales in each release engine.
        ...[1, 1.25, 1.5, 2].map((deviceScaleFactor) => ({
          browser,
          name: `${browser}-overlay-arrow-${deviceScaleFactor}`,
          include: [overlayArrowSpec],
          provider: playwright({
            ...(launchOptions && { launchOptions }),
            contextOptions: { deviceScaleFactor, viewport: { width: 640, height: 480 } },
          }),
          provide: { overlayDeviceScale: deviceScaleFactor },
          fileParallelism: false,
        })),
      ],
    },
  },
});
