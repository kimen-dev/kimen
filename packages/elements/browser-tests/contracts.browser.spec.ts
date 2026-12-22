import { markBrowserNotApplicable } from './suite-applicability';
// Cross-cutting contracts: what EVERY component owes a user, in every theme
// and scheme, asserted once over the whole published set instead of being
// re-written (or forgotten) per component.
//
// Each contract mounts the same state galleries the visual gate uses, from the
// BUILT elements (Art. III), on a page that loads exactly what a consumer
// loads: the token stylesheets and the page contract. Nothing here knows a
// component's internals or its token names — it measures what the browser
// computed, so the suite survives a redesign and a token refactor unchanged.

import pageContractCss from '@kimen/tokens/css/base?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import onmarsCss from '@kimen/tokens/css?raw';
import axe from 'axe-core';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { commands, page, server } from 'vitest/browser';

import { applicationPages } from '../src/components/ki-app-shell/examples';
import { componentTags, defineAllComponents } from './all-components';
import { expectAccessible, parkPointer, pointerRestsOnNothing, userAgentControls } from './axe';
import {
  applyTextSpacing,
  clippedText,
  fingerprint,
  fingerprintDifferences,
  hasEmptySceneTextClip,
  sceneCaptionMeasurement,
  sceneSvgTextMeasurements,
  svgTextMeasurement,
  textMeasurements,
} from './contracts';
import { isShadowRenderPending } from './rendered';
import type { VisualComponent } from './visual/galleries';
import { fixtureFor } from './visual/galleries';

type Scheme = 'dark' | 'light';
type Theme = 'material3' | 'onmars';
type Combination = readonly [Theme, Scheme];

const combinations: readonly Combination[] = [
  ['onmars', 'light'],
  ['onmars', 'dark'],
  ['material3', 'light'],
  ['material3', 'dark'],
];
const [defaultCombination, ...otherCombinations] = combinations as [Combination, ...Combination[]];
const nameOf = ([theme, scheme]: Combination): string => `${theme}/${scheme}`;

const STYLESHEETS: readonly (readonly [string, string])[] = [
  ['contracts-onmars', onmarsCss],
  ['contracts-material3', material3Css],
  ['contracts-page', pageContractCss],
];
const SHADOW_RENDER_DEADLINE_MS = 1500;
const DEFAULT_VIEWPORT = { height: 896, width: 414 };
const REFLOW_VIEWPORT = { height: 640, width: 320 };

const browserCommands = commands as unknown as {
  emulateReducedMotion: (value: 'no-preference' | 'reduce' | null) => Promise<void>;
};

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

function applyCombination([theme, scheme]: Combination): void {
  const root = document.documentElement;
  if (theme === 'onmars') {
    root.removeAttribute('data-ki-theme');
  } else {
    root.setAttribute('data-ki-theme', theme);
  }
  root.setAttribute('data-ki-color-scheme', scheme);
}

async function waitForShadowRender(wrapper: HTMLElement): Promise<void> {
  const hosts = [...wrapper.querySelectorAll<HTMLElement>('*')].filter((element) =>
    element.localName.startsWith('ki-'),
  );
  await Promise.all(
    [...new Set(hosts.map((host) => host.localName))].map((tag) => customElements.whenDefined(tag)),
  );
  const pending = (): boolean => hosts.some(isShadowRenderPending);
  const deadline = Date.now() + SHADOW_RENDER_DEADLINE_MS;
  while (pending() && Date.now() < deadline) {
    await nextFrame();
  }
  await nextFrame();
  await nextFrame();
}

/** One component's state gallery on a consumer page, popups opened. */
async function mountGallery(
  component: VisualComponent,
  { fluid = false, applicationPage }: { fluid?: boolean; applicationPage?: string } = {},
): Promise<HTMLElement> {
  document.body.replaceChildren();
  const gallery = fixtureFor(component).gallery;
  const wrapper = document.createElement(applicationPage === undefined ? 'section' : 'div');
  if (applicationPage === undefined) wrapper.setAttribute('aria-label', component);
  wrapper.style.cssText = [
    'display:flex',
    'flex-direction:column',
    'gap:16px',
    'box-sizing:border-box',
    'padding:16px',
    fluid ? 'max-inline-size:100%' : `inline-size:${String(gallery.width ?? 640)}px`,
    ...(gallery.minHeight === undefined ? [] : [`min-block-size:${String(gallery.minHeight)}px`]),
  ].join(';');
  wrapper.innerHTML = applicationPage ?? gallery.html;
  if (wrapper.querySelector(component) === null) {
    throw new Error(`${component}/gallery.ts must mount <${component}> for the shared checks`);
  }
  document.body.append(wrapper);
  await waitForShadowRender(wrapper);
  await gallery.prepare?.(wrapper);
  await nextFrame();
  await nextFrame();
  return wrapper;
}

beforeAll(async () => {
  defineAllComponents();
  for (const [id, css] of STYLESHEETS) {
    const style = document.createElement('style');
    style.id = id;
    style.textContent = css;
    document.head.append(style);
  }
  document.body.style.margin = '0';
  await browserCommands.emulateReducedMotion('reduce');
});

afterAll(async () => {
  for (const [id] of STYLESHEETS) {
    document.getElementById(id)?.remove();
  }
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
  document.body.replaceChildren();
  document.body.removeAttribute('style');
  await browserCommands.emulateReducedMotion('no-preference');
});

describe.each(combinations)('contracts in %s / %s', (...combination) => {
  it.each(componentTags)('%s passes the automated accessibility audit', async (component) => {
    applyCombination(combination);
    // Each application shell owns a page's landmarks. Audit the gallery's
    // examples one at a time in a neutral wrapper.
    const examples = component === 'ki-app-shell' ? applicationPages : [undefined];
    for (const applicationPage of examples) {
      const wrapper = await mountGallery(
        component,
        applicationPage === undefined ? {} : { applicationPage },
      );
      if (component.startsWith('ki-scene-') || component === 'ki-explainer')
        await document.fonts.ready;

      // The gallery's own native buttons are the user agent's paint, not the
      // component's (userAgentControls): the audit covers what Kimen paints.
      await expectAccessible({ include: [wrapper], exclude: userAgentControls(wrapper) });
      // WCAG 2.5.8 (AA since 2.2): axe ships this rule disabled by default.
      const targets = await axe.run(wrapper, {
        runOnly: { type: 'rule', values: ['target-size'] },
      });
      expect(
        targets.violations.flatMap((violation) => violation.nodes.map((node) => node.html)),
      ).toEqual([]);
    }
  });

  it.each(componentTags)('%s keeps every active text run at AA contrast', async (component) => {
    applyCombination(combination);
    const wrapper = await mountGallery(component);

    const failing = textMeasurements(wrapper, { exclude: userAgentControls(wrapper) })
      .filter((measurement) => measurement.ratio < measurement.required - 0.005)
      .map(
        (measurement) =>
          `${measurement.kind} "${measurement.text}" in ${measurement.where}: ` +
          `${measurement.ratio.toFixed(2)}:1 < ${String(measurement.required)}:1`,
      );
    expect(failing).toEqual([]);
  });
});

describe('contracts when the theme or scheme changes at runtime', () => {
  it.each(componentTags)(
    '%s restyles live exactly like a fresh mount, with nothing left stale',
    async (component) => {
      try {
        await browserCommands.emulateReducedMotion('no-preference');
        applyCombination(defaultCombination);
        await mountGallery(component);
        // Switch the preference with shadow roots present so WebKit re-evaluates
        // their media queries. Take the references from mounts started after
        // the change, since the first mount can still show an entrance animation.
        await browserCommands.emulateReducedMotion('reduce');
        await nextFrame();
        expect(matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
        const fresh = new Map<string, string[]>();
        for (const combination of combinations) {
          applyCombination(combination);
          const wrapper = await mountGallery(component);
          // Both readings at rest, so park against the layout being read. A
          // corner picked before the mount can end up under a component, and
          // a hover that lands on one reading and not the other is a race on
          // hover state, not a stale style.
          await parkPointer();
          expect(pointerRestsOnNothing(), `pointer over the ${nameOf(combination)} mount`).toBe(
            true,
          );
          fresh.set(nameOf(combination), await fingerprint(wrapper));
        }

        applyCombination(defaultCombination);
        const wrapper = await mountGallery(component);
        for (const combination of [...otherCombinations, defaultCombination]) {
          applyCombination(combination);
          await parkPointer();
          expect(pointerRestsOnNothing(), `pointer over ${nameOf(combination)} switched live`).toBe(
            true,
          );
          // Poll for the finished restyle on loaded runners.
          await expect
            .poll(
              async () =>
                fingerprintDifferences(
                  fresh.get(nameOf(combination)) ?? [],
                  await fingerprint(wrapper),
                ),
              { message: `after switching live to ${nameOf(combination)}`, timeout: 2000 },
            )
            .toEqual([]);
        }
      } finally {
        await browserCommands.emulateReducedMotion('reduce');
      }
    },
  );
});

describe('contracts under user-controlled layout', () => {
  beforeAll(() => {
    applyCombination(defaultCombination);
  });

  afterAll(async () => {
    await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
  });

  it.each(componentTags)('%s reflows at 320px with no page-level scroll', async (component) => {
    await page.viewport(REFLOW_VIEWPORT.width, REFLOW_VIEWPORT.height);
    await mountGallery(component, { fluid: true });

    // WCAG 1.4.10: content fits a 320 CSS px viewport without two-dimensional
    // scrolling.
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(
      document.documentElement.clientWidth,
    );
  });

  it.each(componentTags)('%s loses no text to the 1.4.12 spacing overrides', async (component) => {
    await page.viewport(DEFAULT_VIEWPORT.width, DEFAULT_VIEWPORT.height);
    const wrapper = await mountGallery(component);
    const before = clippedText(wrapper);

    const restore = applyTextSpacing(wrapper);
    await nextFrame();
    await nextFrame();
    const introduced = clippedText(wrapper).filter((box) => !before.includes(box));
    restore();

    expect(introduced).toEqual([]);
  });
});

it('verifies Process indices when axe flags short SVG text', async (context) => {
  if (server.browser !== 'chromium') {
    markBrowserNotApplicable(context, 'svg-axe-chromium');
  }
  applyCombination(defaultCombination);
  const wrapper = await mountGallery('ki-scene-process');
  await document.fonts.ready;
  const scene = wrapper.querySelector('ki-scene-process');
  const firstIndex = () =>
    scene?.shadowRoot?.querySelector<SVGTextElement>('svg[part="stage"] [part="n0"] > text');
  await expect
    .poll(() => {
      const index = firstIndex();
      return index?.checkVisibility({ opacityProperty: true, visibilityProperty: true })
        ? index.textContent
        : null;
    })
    .toBe('1');

  await expectAccessible(wrapper);

  const index = firstIndex();
  if (!index?.ownerSVGElement) throw new Error('Missing painted Process index');
  index.style.fill = getComputedStyle(index.ownerSVGElement).backgroundColor;
  expect(svgTextMeasurement(index).ratio).toBeLessThan(4.5);
  await expect(expectAccessible(wrapper)).rejects.toThrow(/color-contrast/u);
});

it('measures scene glyph ink over transformed SVG fills and clip reveals', async () => {
  const scope = document.createElement('ki-scene-contrast-fixture');
  const root = scope.attachShadow({ mode: 'open' });
  root.innerHTML = `<svg xmlns="http://www.w3.org/2000/svg" part="stage"
      viewBox="0 0 160 60" width="160" height="60" style="background: white">
    <defs><clipPath id="revealed"><rect width="20" height="60"/></clipPath></defs>
    <g transform="translate(30 0)">
      <rect width="90" height="60" fill="black" clip-path="url(#revealed)"/>
      <text x="5" y="34" fill="white">I</text>
      <text x="40" y="34" fill="black">II</text>
      <text x="45" y="34" fill="white" clip-path="url(#revealed)">Hidden</text>
    </g>
  </svg>`;
  document.body.append(scope);
  try {
    await document.fonts.ready;
    const [white, black] = root.querySelectorAll('text');
    if (!white?.ownerSVGElement || !black) throw new Error('Missing contrast fixture labels');
    expect(svgTextMeasurement(white)).toMatchObject({ ratio: 21, required: 4.5 });
    expect(svgTextMeasurement(black)).toMatchObject({ ratio: 21, required: 4.5 });
    const measureFrame = sceneSvgTextMeasurements(white.ownerSVGElement);
    expect(measureFrame(white)).toMatchObject({ ratio: 21, required: 4.5 });
    expect(measureFrame(black)).toMatchObject({ ratio: 21, required: 4.5 });
    expect(textMeasurements(scope).map(({ text }) => text)).toEqual(['I', 'II']);
    const hidden = root.querySelector<SVGTextElement>('text[clip-path]');
    const clip = root.querySelector('clipPath > rect');
    if (!hidden || !clip) throw new Error('Missing clipped text witness');
    expect(hasEmptySceneTextClip(hidden)).toBe(false);
    clip.setAttribute('width', '0');
    expect(hasEmptySceneTextClip(hidden)).toBe(true);
    clip.setAttribute('width', '20');
    white.style.fill = 'black';
    expect(svgTextMeasurement(white)).toMatchObject({ ratio: 1, required: 4.5 });
    white.style.stroke = 'white';
    white.style.strokeWidth = '4px';
    white.style.paintOrder = 'stroke';
    expect(svgTextMeasurement(white)).toMatchObject({ ratio: 21, required: 4.5 });
  } finally {
    scope.remove();
  }
});

it('verifies a wrapped scene caption only when its paint is unobscured and meets AA', () => {
  const scene = document.createElement('ki-scene-contrast-fixture');
  const shadow = scene.attachShadow({ mode: 'open' });
  shadow.innerHTML = `
    <div style="background:white;color:black;inline-size:180px">
      <div class="scene-layers"></div>
      <div part="caption" aria-live="polite">A held caption wraps across several lines.</div>
      <div part="controls"></div>
    </div>`;
  document.body.replaceChildren(scene);
  const caption = shadow.querySelector<HTMLElement>('[part="caption"]');
  if (!caption) throw new Error('Missing caption');
  try {
    expect(sceneCaptionMeasurement(caption)).toMatchObject({ ratio: 21, required: 4.5 });
    caption.style.color = 'white';
    expect(sceneCaptionMeasurement(caption)).toMatchObject({ ratio: 1, required: 4.5 });
    caption.style.color = 'black';
    const controls = shadow.querySelector<HTMLElement>('[part="controls"]');
    if (!controls) throw new Error('Missing controls');
    controls.style.cssText = 'position:absolute;inset:0;background:white;z-index:1';
    expect(sceneCaptionMeasurement(caption)).toBeUndefined();
  } finally {
    scene.remove();
  }
});
