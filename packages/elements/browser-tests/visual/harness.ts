// Shared visual-regression harness (Art. X: zero-flake determinism).
//
// Each capture renders one per-component state gallery from the BUILT
// dist/components output (what ships is what is asserted, Art. III) with the
// real token stylesheets, the vendored font fixtures (Instrument Sans and
// Newsreader for onmars, Roboto for material3) to pin text metrics,
// reduced-motion emulation and DPR 1 headless Chromium. The matcher runs
// strict comparator defaults: zero mismatched pixels, per-pixel threshold 0.1
// (rasterization noise only, so a color delta under ~26/255 is a documented
// blind spot covered by the token gate), antialiased pixels ignored.
//
// Baseline arbiters are the CI-generated linux PNGs committed under
// __screenshots__/; darwin PNGs are a personal safety net and stay
// gitignored. The gate arms explicitly via the versioned visual/ARMED
// marker: while it reads `false`, a capture whose platform baseline does not
// exist yet SKIPS with a loud notice instead of failing, so the harness can
// merge before the bootstrap dispatch of visual-baselines.yml produces the
// first linux baselines. See ../README.md for the full bootstrap and
// regeneration flow.

import material3Css from '@kimen/tokens/css/material3?raw';
import onmarsFontsCss from '@kimen/tokens/css/onmars-fonts.css?inline';
import onmarsCss from '@kimen/tokens/css?raw';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { defineAllComponents } from '../all-components';
import { isShadowRenderPending } from '../rendered';
import robotoWoff2Url from './fonts/RobotoVariable.woff2?url';
import type { VisualComponent, VisualGallery } from './galleries';
import { fixtureFor } from './galleries';
import { visualGalleryThemes } from './theme-matrix';

type Scheme = 'dark' | 'light';
type Theme = 'material3' | 'onmars';

type Gallery = VisualGallery & { inlinePadding?: number };

type VisualSuiteOptions = {
  scheme: Scheme;
} & (
  | { component: VisualComponent; define?: readonly (() => void)[] }
  | { name: string; gallery: Gallery; define: readonly (() => void)[] }
);

const browserCommands = commands as unknown as {
  emulateColorScheme: (scheme: 'dark' | 'light' | null) => Promise<void>;
  emulateReducedMotion: (value: 'no-preference' | 'reduce' | null) => Promise<void>;
  resetPointer: () => Promise<void>;
  recordVisualComparison: (
    screenshotName: string,
    status: 'passed' | 'failed' | 'not-run',
  ) => Promise<void>;
  visualGateStatus: (screenshotName: string) => Promise<{
    armed: boolean;
    baselineExists: boolean;
    required: boolean;
    updateMode: 'all' | 'new' | 'none';
  }>;
};

const ONMARS_STYLE_ID = 'vr-onmars-tokens';
const ONMARS_FONT_STYLE_ID = 'vr-onmars-fonts';
const MATERIAL3_STYLE_ID = 'vr-material3-tokens';

// The default 414x896 tester viewport does not fit the headless window, so
// Vitest CSS-scales the iframe (~0.8) and captures come out resized with
// fractional-scaling artifacts. A viewport that fits the window keeps the
// orchestrator at scale 1: captured pixels equal CSS pixels (DPR 1).
const VIEWPORT_HEIGHT = 700;
const DEFAULT_VIEWPORT = { height: 896, width: 414 };

// The matcher stabilizes on two identical consecutive captures; 3000 ms
// bounds that stabilization loop and stays well under the test timeout so a
// red capture always reports the comparator verdict ("N pixels differ")
// instead of dying as an opaque test timeout. The assertion is a ONE-SHOT
// `expect(...)`: `expect.element(...)` would re-run the failing matcher in a
// poll loop until the test timeout and swallow the comparator message
// (verified against vitest 4.1.9). The test timeout then only bounds a
// slow-but-green CI mount (Art. III latency, Art. X: a timeout is never a
// tolerance).
const CAPTURE_TIMEOUT_MS = 3000;
const VISUAL_TEST_TIMEOUT_MS = 10_000;
const SHADOW_RENDER_DEADLINE_MS = 1500;
const DISARMED_NOTICE = 'visual gate DISARMED — bootstrap pending, see README';

// Animation's built player registers this key. An Animation source import
// here would add a reverse dependency to Elements in the build graph.
const scenePaintSettled = Symbol.for('kimen.animation.scenePaintSettled');

interface GalleryScene extends HTMLElement {
  [scenePaintSettled]?: () => Promise<void>;
  seek(time: number): Promise<void>;
}

let fixtureFontsLoaded = false;

async function ensureFixtureFonts(): Promise<void> {
  if (!fixtureFontsLoaded) {
    // Vite rebases the font URLs in the published CSS, which supplies the
    // weight ranges and leaves Newsreader's 6–72 optical-size axis automatic.
    injectStylesheet(onmarsFontsCss, ONMARS_FONT_STYLE_ID);
    const roboto = new FontFace('Roboto', `url(${robotoWoff2Url}) format('woff2')`, {
      weight: '100 900',
    });
    const [instrumentSans, newsreader] = await Promise.all([
      document.fonts.load('400 16px "Instrument Sans"'),
      document.fonts.load('500 16px Newsreader'),
      roboto.load(),
    ]);
    expect(instrumentSans, 'Instrument Sans fixture').toHaveLength(1);
    expect(newsreader, 'Newsreader fixture').toHaveLength(1);
    document.fonts.add(roboto);
    fixtureFontsLoaded = true;
  }
  await document.fonts.ready;
}

function injectStylesheet(css: string, id: string): void {
  if (document.getElementById(id)) {
    return;
  }
  const style = document.createElement('style');
  style.id = id;
  style.textContent = css;
  document.head.append(style);
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function waitForShadowRender(wrapper: HTMLElement): Promise<void> {
  const kiElements = [...wrapper.querySelectorAll('*')].filter((element) =>
    element.tagName.toLowerCase().startsWith('ki-'),
  );
  const tags = [...new Set(kiElements.map((element) => element.tagName.toLowerCase()))];
  // All fixture definitions run before mounting. A missing registration cannot
  // settle on its own and would otherwise consume the entire screenshot timeout.
  const undefinedTags = tags.filter((tag) => !customElements.get(tag));
  if (undefinedTags.length) {
    throw new Error(`Missing visual gallery registrations: ${undefinedTags.join(', ')}`);
  }
  const pending = (): boolean => kiElements.some(isShadowRenderPending);
  const deadline = Date.now() + SHADOW_RENDER_DEADLINE_MS;
  while (pending() && Date.now() < deadline) {
    await nextFrame();
  }
  if (pending()) {
    // A half-rendered gallery must never reach the comparator: it would
    // either poison a freshly created baseline or produce a misleading
    // pixel diff. Fail loudly with the offending tags instead.
    const stuck = [
      ...new Set(
        kiElements.filter(isShadowRenderPending).map((element) => element.tagName.toLowerCase()),
      ),
    ];
    throw new Error(
      `waitForShadowRender: shadow content did not paint within ${String(
        SHADOW_RENDER_DEADLINE_MS,
      )}ms for: ${stuck.join(', ')}`,
    );
  }
  await nextFrame();
  await nextFrame();
}

function animationScenes(wrapper: HTMLElement): GalleryScene[] {
  return [...wrapper.querySelectorAll<GalleryScene>('*')].filter(
    ({ localName }) => localName === 'ki-explainer' || localName.startsWith('ki-scene-'),
  );
}

export async function mountGallery(gallery: Gallery, theme: Theme): Promise<HTMLElement> {
  await ensureFixtureFonts();
  document.body.replaceChildren();
  // Deterministic geometry: zero margin plus a wrapper as wide as the
  // viewport (page.viewport uses gallery.width) pins static content at
  // scale 1 with no offset. Top-layer content (modal dialogs) centers in
  // the VIEWPORT, not in this wrapper: horizontally both coincide because
  // wrapper width equals viewport width, while vertically the dialog sits
  // at the viewport midpoint — minHeight only guarantees it stays inside
  // the captured area, not that it is vertically centered in the PNG.
  document.body.style.margin = '0';
  document.documentElement.removeAttribute('data-ki-theme');
  injectStylesheet(onmarsCss, ONMARS_STYLE_ID);
  if (theme === 'material3') {
    injectStylesheet(material3Css, MATERIAL3_STYLE_ID);
    document.documentElement.setAttribute('data-ki-theme', 'material3');
  }
  const wrapper = document.createElement('div');
  wrapper.setAttribute('data-testid', 'kimen-visual-gallery');
  wrapper.style.cssText = [
    'display:flex',
    'flex-direction:column',
    'gap:16px',
    'box-sizing:border-box',
    `inline-size:${String(gallery.width ?? 640)}px`,
    ...(gallery.minHeight === undefined ? [] : [`min-block-size:${String(gallery.minHeight)}px`]),
    'padding-block:24px',
    `padding-inline:${String(gallery.inlinePadding ?? 24)}px`,
    'background:var(--ki-surface-s0)',
    'color:var(--ki-text-high-em)',
    'font-family:var(--ki-font-family-body)',
    // The deterministic focus lands inside text fields, whose blinking caret
    // is nondeterministic at capture time (the gate caught a 45-125px phase
    // drift on the ki-input galleries). Transparent caret, identical layout.
    'caret-color:transparent',
  ].join(';');
  wrapper.innerHTML = gallery.html;
  const scenes = animationScenes(wrapper);
  for (const scene of scenes) {
    scene.setAttribute('autoplay', 'false');
    if (scene.getAttribute('motion') !== 'storyboard') scene.setAttribute('motion', 'reduced');
  }
  document.body.append(wrapper);
  await waitForShadowRender(wrapper);
  await Promise.all(scenes.map((scene) => scene.seek(0)));
  await gallery.prepare?.(wrapper);
  if (gallery.focusFirst === true) {
    // Explicit focus avoids the tester iframe's previous keyboard position or focus heuristics.
    const first = [...wrapper.querySelectorAll<HTMLElement>('*')].find((el) =>
      el.tagName.startsWith('KI-'),
    );
    first?.focus({ focusVisible: true });
    await nextFrame();
    await nextFrame();
  }
  if (theme === 'onmars') await gallery.hoverOnmars?.();

  await Promise.all(
    animationScenes(wrapper).map((scene) => {
      if (scene.getAttribute('autoplay') !== 'false')
        throw new Error(`Autoplay must be off during gallery capture for ${scene.localName}`);
      const settle = scene[scenePaintSettled];
      if (!settle) throw new Error(`Missing paint settlement signal on ${scene.localName}`);
      return settle();
    }),
  );
  return wrapper;
}

export function runVisualSuite(options: VisualSuiteOptions): void {
  const { define, scheme } = options;
  const name = 'name' in options ? options.name : options.component;
  const gallery = 'gallery' in options ? options.gallery : fixtureFor(options.component).gallery;
  const themes = visualGalleryThemes(name, scheme);

  describe(`${name} visual gallery [${scheme}]`, () => {
    beforeAll(async () => {
      if (define === undefined) {
        defineAllComponents();
      } else {
        for (const defineElement of define) {
          defineElement();
        }
      }
      await browserCommands.emulateColorScheme(scheme);
      await browserCommands.emulateReducedMotion('reduce');
      await page.viewport(gallery.width ?? 640, VIEWPORT_HEIGHT);
    });

    afterAll(async () => {
      document.documentElement.removeAttribute('data-ki-theme');
      await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
      // Restore the Playwright CONTEXT defaults, never null: null falls back
      // to the host system preference and would leak a machine-dependent
      // scheme into whichever functional spec reuses this tester session
      // (observed: a dark-mode host turned the light instance dark).
      await browserCommands.emulateReducedMotion('no-preference');
      await browserCommands.emulateColorScheme('light');
    });

    for (const theme of themes) {
      it(`${theme} ${scheme} state gallery matches the platform baseline`, {
        timeout: VISUAL_TEST_TIMEOUT_MS,
      }, async (testContext) => {
        const screenshotName = `${name}-${theme}-${scheme}-gallery`;
        // Two-step arming (bootstrap deadlock breaker): while visual/ARMED
        // reads `false`, a missing platform baseline is a LOUD SKIP instead
        // of a red, so the harness can land before the founder-dispatched
        // visual-baselines run produces the first linux PNGs. An explicit
        // update run (`--update=all`) always proceeds — that is the run
        // that creates baselines. Once ARMED reads `true`, a missing
        // baseline is red again (scripts/tests/visual-gate.test.mjs pins
        // that armed implies committed linux baselines).
        const gate = await browserCommands.visualGateStatus(screenshotName);
        if (gate.required && (!gate.armed || !gate.baselineExists || gate.updateMode === 'all')) {
          await browserCommands.recordVisualComparison(screenshotName, 'not-run');
          throw new Error(
            `Release comparison not run for ${screenshotName}. An armed baseline is required in comparison mode.`,
          );
        }
        if (!gate.armed && !gate.baselineExists && gate.updateMode !== 'all') {
          const notice = `${DISARMED_NOTICE} (skipping ${screenshotName})`;
          console.warn(notice);
          testContext.skip(notice);
        }
        try {
          await browserCommands.resetPointer();
          await mountGallery(gallery, theme);
          // Use a browser locator as the assertion subject. On a red capture
          // the reporter can serialize locator diagnostics without traversing
          // the live DOM's native accessors.
          await expect(page.getByTestId('kimen-visual-gallery')).toMatchScreenshot(screenshotName, {
            timeout: CAPTURE_TIMEOUT_MS,
          });
        } catch (error) {
          if (gate.required) await browserCommands.recordVisualComparison(screenshotName, 'failed');
          throw error;
        }
        if (gate.required) await browserCommands.recordVisualComparison(screenshotName, 'passed');
      });
    }
  });
}
