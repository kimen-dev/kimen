// @spec:001-tokens-theming
// Bare-page contract (Art. III: the reproduction IS a failing test).
//
// Every other rendering surface in this repository paints the environment the
// components are supposed to bring themselves. The visual harness sets
// `background`, `color` and `font-family` on the wrapper that is the
// flat-tree ancestor of every gallery host (visual/harness.ts), so all 174
// committed baselines were captured under conditions the published package
// never provides; the packed-consumer smoke renders exactly one component,
// and it is one of the eleven that already declare a family.
//
// This suite deliberately provides NOTHING. It loads the token stylesheet a
// consumer loads and mounts the same galleries the visual gate uses inside a
// wrapper carrying no inherited typography, colour or surface at all. What
// survives here is what a stranger actually sees on their own page.
import pageContractCss from '@kimen/tokens/css/base?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';

import { userAgentControls } from './axe';
import { componentTags, defineAllComponents } from './all-components';
import { hasEmptySceneTextClip, isSceneSvgText, svgTextMeasurement } from './contracts';
import type { VisualComponent } from './visual/galleries';
import { isShadowRenderPending } from './rendered';
import { fixtureFor } from './visual/galleries';
import { mediaPreferencePollOptions } from './media-preference';

const TEXT_MIN_RATIO = 4.5;
const browserCommands = commands as unknown as {
  emulateColorScheme: (scheme: 'dark' | 'light' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

const TOKENS_STYLE_ID = 'bare-page-tokens';
const SHADOW_RENDER_DEADLINE_MS = 1500;

/**
 * The typeface a consumer is entitled to: the one a Kimen page shows once it
 * opts into the shipped page contract. Measured, not hardcoded and not read
 * by token name, so a theme that changes its body family still holds the
 * contract. If the page contract is already loaded it is left in place.
 */
function expectedFontFamily(): string {
  const style = document.createElement('style');
  style.textContent = pageContractCss;
  document.head.append(style);
  const family = getComputedStyle(document.documentElement).fontFamily;
  style.remove();
  return family;
}

/** Computed `font-family` strings quote families inconsistently across engines. */
function normalizeFamily(value: string): string {
  return value
    .replaceAll(/["']/gu, '')
    .replaceAll(/\s*,\s*/gu, ',')
    .trim();
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

interface Rgba {
  r: number;
  g: number;
  b: number;
  a: number;
}

function parseRgb(value: string): Rgba {
  // A colour computed from color-mix() — such as a translucent ramp variant
  // (spec 001 S15) — serializes as color(srgb …), with channels from 0 to 1.
  const srgb = /color\(srgb ([\d.]+) ([\d.]+) ([\d.]+)(?: \/ ([\d.]+))?\)/u.exec(value);
  if (srgb !== null) {
    return {
      r: Number(srgb[1]) * 255,
      g: Number(srgb[2]) * 255,
      b: Number(srgb[3]) * 255,
      a: srgb[4] === undefined ? 1 : Number(srgb[4]),
    };
  }
  const parts = value.match(/[\d.]+/gu);
  if (parts === null || parts.length < 3) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  return {
    r: Number(parts[0]),
    g: Number(parts[1]),
    b: Number(parts[2]),
    a: parts[3] === undefined ? 1 : Number(parts[3]),
  };
}

function over(fg: Rgba, bg: Rgba): Rgba {
  const a = fg.a + bg.a * (1 - fg.a);
  if (a === 0) {
    return { r: 0, g: 0, b: 0, a: 0 };
  }
  const mix = (f: number, b: number): number => (f * fg.a + b * bg.a * (1 - fg.a)) / a;
  return { r: mix(fg.r, bg.r), g: mix(fg.g, bg.g), b: mix(fg.b, bg.b), a };
}

function luminance({ r, g, b }: Rgba): number {
  const channel = (value: number): number => {
    const n = value / 255;
    return n <= 0.04045 ? n / 12.92 : ((n + 0.055) / 1.055) ** 2.4;
  };
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
}

function ratio(fg: Rgba, bg: Rgba): number {
  const lighter = Math.max(luminance(fg), luminance(bg));
  const darker = Math.min(luminance(fg), luminance(bg));
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * The colour actually behind an element, composited up the FLAT tree — through
 * shadow boundaries via `getRootNode().host`, not just `parentElement`, because
 * slotted content's painted backdrop is the shadow element containing the
 * `<slot>`. Stops at the first opaque layer; falls back to the canvas.
 *
 * KNOWN LIMITATION, stated rather than discovered later: only
 * `backgroundColor` is read, so a surface painted purely with a
 * `background-image` gradient composites straight through. It does not bite
 * today — ki-button, the one component shipping MarsUI's gradient material,
 * paints its fill with `background-color` and uses `background-image` only for
 * an overlay that defaults to `none`, so the label measures against the real
 * brand fill. It is exactly the case axe reports as `bgGradient` incomplete,
 * and if a component ever paints its whole surface from a gradient this walk
 * must learn to sample it.
 */
function flatParent(node: Element): Element | null {
  // Slotted content is painted over the shadow element containing the <slot>,
  // which `parentElement` never reaches — it returns the light-DOM parent.
  const slot = (node as HTMLElement).assignedSlot;
  if (slot !== null) {
    return slot;
  }
  if (node.parentElement !== null) {
    return node.parentElement;
  }
  const root = node.getRootNode();
  return root instanceof ShadowRoot ? root.host : null;
}

function backdropOf(element: Element): Rgba {
  let composited: Rgba = { r: 0, g: 0, b: 0, a: 0 };
  let node: Element | null = element;
  while (node !== null) {
    composited = over(composited, parseRgb(getComputedStyle(node).backgroundColor));
    if (composited.a >= 1) {
      return composited;
    }
    node = flatParent(node);
  }
  // Nothing opaque anywhere: the user agent canvas, in whichever scheme the
  // user agent is actually painting it.
  return canvasColor();
}

/**
 * The colour the user agent paints the page canvas with. It is not readable
 * from the root's computed `background-color` (transparent on a bare page), so
 * it is read through the `Canvas` system colour, which resolves against the
 * root's used colour scheme exactly as the canvas itself does.
 */
function canvasColor(): Rgba {
  const probe = document.createElement('div');
  probe.style.backgroundColor = 'Canvas';
  document.documentElement.append(probe);
  const color = parseRgb(getComputedStyle(probe).backgroundColor);
  probe.remove();
  return color;
}

/**
 * Inactive text is exempt (WCAG 1.4.3), the same exemption the token contrast
 * sweep grants its `-disabled-` cells. Walked up the FLAT tree so a disabled
 * host reaches the row its shadow renders.
 */
function isInactive(element: Element): boolean {
  let node: Element | null = element;
  while (node !== null) {
    if (node.hasAttribute('disabled') || node.getAttribute('aria-disabled') === 'true') {
      return true;
    }
    node = flatParent(node);
  }
  return false;
}

/** Elements rendering their own visible text, light DOM and shadow alike. */
function textBearing(wrapper: HTMLElement): Element[] {
  const candidates = [...wrapper.querySelectorAll('*'), ...shadowDescendants(wrapper)];
  return candidates.filter((element) => {
    const ownText = [...element.childNodes]
      .filter((node) => node.nodeType === Node.TEXT_NODE)
      .map((node) => node.textContent ?? '')
      .join('')
      .trim();
    if (ownText === '' || isInactive(element)) {
      return false;
    }
    if (
      element instanceof SVGTextContentElement &&
      isSceneSvgText(element) &&
      hasEmptySceneTextClip(element)
    )
      return false;
    // The bare `checkVisibility()` ignores `visibility` and `opacity`, so a
    // tooltip bubble parked at `visibility: hidden` — which is how the rest
    // state is captured — reads as painted and measures its own unset surface.
    return element.checkVisibility({
      contentVisibilityAuto: true,
      opacityProperty: true,
      visibilityProperty: true,
    });
  });
}

function shadowHosts(root: ParentNode): HTMLElement[] {
  return [...root.querySelectorAll<HTMLElement>('*')].filter((element) =>
    element.tagName.toLowerCase().startsWith('ki-'),
  );
}

/** Every element inside any shadow root reachable from the wrapper. */
function shadowDescendants(wrapper: HTMLElement): Element[] {
  const found: Element[] = [];
  const walk = (root: ParentNode): void => {
    for (const host of shadowHosts(root)) {
      const shadow = host.shadowRoot;
      if (shadow === null) {
        continue;
      }
      found.push(...shadow.querySelectorAll('*'));
      walk(shadow);
    }
  };
  walk(wrapper);
  return found;
}

async function waitForShadowRender(wrapper: HTMLElement): Promise<void> {
  const hosts = shadowHosts(wrapper);
  await Promise.all(
    [...new Set(hosts.map((element) => element.tagName.toLowerCase()))].map((tag) =>
      customElements.whenDefined(tag),
    ),
  );
  const pending = (): boolean => hosts.some(isShadowRenderPending);
  const deadline = Date.now() + SHADOW_RENDER_DEADLINE_MS;
  while (pending() && Date.now() < deadline) {
    await nextFrame();
  }
  await nextFrame();
}

/**
 * A consumer page: the token stylesheet and nothing else. No `font-family`,
 * no `color`, no `background` anywhere in the ancestor chain — exactly the
 * three declarations the visual harness supplies and the package does not.
 */
async function mountBare(component: VisualComponent): Promise<HTMLElement> {
  document.body.replaceChildren();
  document.body.removeAttribute('style');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
  if (!document.getElementById(TOKENS_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = TOKENS_STYLE_ID;
    style.textContent = tokensCss;
    document.head.append(style);
  }
  const gallery = fixtureFor(component).gallery;
  const wrapper = document.createElement('div');
  wrapper.innerHTML = gallery.html;
  document.body.append(wrapper);
  await waitForShadowRender(wrapper);
  await gallery.prepare?.(wrapper);
  await nextFrame();
  return wrapper;
}

/** Include the shadow parts and hosts that supply inherited ink or a backdrop. */
function textPaintElements(wrapper: HTMLElement): Set<Element> {
  const elements = new Set<Element>();
  for (const text of textBearing(wrapper)) {
    let node: Element | null = text;
    while (node !== null && !elements.has(node)) {
      elements.add(node);
      node = flatParent(node);
    }
  }
  return elements;
}

async function settleBareScheme(wrapper: HTMLElement, scheme: 'light' | 'dark'): Promise<void> {
  const preference = matchMedia(`(prefers-color-scheme: ${scheme})`);
  const paintSnapshot = (signal: AbortSignal): string | undefined => {
    if (signal.aborted || !preference.matches) return undefined;
    return JSON.stringify(
      Array.from(textPaintElements(wrapper), (element) => {
        const { color, backgroundColor } = getComputedStyle(element);
        return [color, backgroundColor];
      }),
    );
  };

  await browserCommands.emulateColorScheme(scheme);
  await expect
    .poll(
      async ({ signal }) => {
        await nextFrame();
        const previous = paintSnapshot(signal);
        if (previous === undefined) return false;
        await nextFrame();
        return paintSnapshot(signal) === previous;
      },
      {
        message: `the mounted gallery text and backdrops must settle in the ${scheme} scheme`,
        ...mediaPreferencePollOptions,
      },
    )
    .toBe(true);
}

async function withBarePreferences(
  component: VisualComponent,
  check: (wrapper: HTMLElement) => void | Promise<void>,
  scheme?: 'light' | 'dark',
): Promise<void> {
  const wrapper = await mountBare(component);
  // Resolve the shadow styles before changing any media preference.
  wrapper.getBoundingClientRect();
  try {
    await browserCommands.emulateReducedMotion('reduce');
    // The media query can match before WebKit has updated the mounted shadow styles.
    const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
    await expect
      .poll(
        async ({ signal }) => {
          await nextFrame();
          return (
            !signal.aborted &&
            reducedMotion.matches &&
            Array.from(textPaintElements(wrapper)).every((element) =>
              getComputedStyle(element)
                .transitionDuration.split(',')
                .every((duration) => Number.parseFloat(duration) === 0),
            )
          );
        },
        {
          message: 'the mounted gallery text and backdrops must have zero transition durations',
          ...mediaPreferencePollOptions,
        },
      )
      .toBe(true);
    if (scheme === 'dark') {
      // Force a real light-to-dark preference change with the shadow roots mounted.
      await settleBareScheme(wrapper, 'light');
    }
    if (scheme) await settleBareScheme(wrapper, scheme);
    await check(wrapper);
  } finally {
    try {
      if (scheme) await browserCommands.emulateColorScheme(null);
    } finally {
      await browserCommands.emulateReducedMotion(null);
    }
  }
}

beforeAll(defineAllComponents);

describe('bare-page typography contract', () => {
  it.each(componentTags)(
    '%s uses the page-contract typeface on its own host',
    async (component) => {
      const wrapper = await mountBare(component);
      const expected = normalizeFamily(expectedFontFamily());
      expect(expected, 'the token stylesheet must publish a body family').not.toBe('');

      const offenders = shadowHosts(wrapper)
        // A data declaration with no slot cannot inherit through the flat tree.
        .filter((host) => host.assignedSlot !== null || !host.parentElement?.shadowRoot)
        .filter((host) => normalizeFamily(getComputedStyle(host).fontFamily) !== expected)
        .map((host) => `${host.tagName.toLowerCase()}: ${getComputedStyle(host).fontFamily}`);

      expect(
        [...new Set(offenders)],
        `${component} inherits the user agent typeface on a bare page; it must declare font-family on :host from a --ki-* token`,
      ).toEqual([]);
    },
  );

  // Slotted and shadow text inherits through the flat tree, so :host covers
  // it — but the user agent stylesheet sets `font` on native form controls
  // and buttons, and that beats inheritance. Those need an explicit reset.
  it.each(componentTags)(
    '%s uses the page-contract typeface on its native controls',
    async (component) => {
      const wrapper = await mountBare(component);
      const expected = normalizeFamily(expectedFontFamily());

      const offenders = shadowDescendants(wrapper)
        .filter((element) => ['BUTTON', 'INPUT', 'SELECT', 'TEXTAREA'].includes(element.tagName))
        // Non-rendered proxies carry no glyphs, so their family can never reach
        // a reader: the opacity:0 inputs behind a painted track, and the
        // display:none validity donor ki-select keeps for constraint validation.
        .filter((element) => element.checkVisibility() && getComputedStyle(element).opacity !== '0')
        .filter((element) => normalizeFamily(getComputedStyle(element).fontFamily) !== expected)
        .map(
          (element) => `${element.tagName.toLowerCase()}: ${getComputedStyle(element).fontFamily}`,
        );

      expect(
        [...new Set(offenders)],
        `${component} renders a native control in the user agent typeface; it needs an explicit font reset`,
      ).toEqual([]);
    },
  );
});

/**
 * The token stylesheet declares the colour scheme itself, because the tokens
 * resolve from it: a scheme-dependent token is `light-dark()`, and the
 * declaration that picks its branch is the same one that tells the user agent
 * which canvas, scrollbars, native controls and autofill to paint. One
 * declaration, so the two cannot disagree — which is what they did while
 * `color-scheme` lived only in the opt-in page contract and the tokens followed
 * `prefers-color-scheme` on their own.
 */
describe('token stylesheet colour-scheme contract', () => {
  afterAll(() => {
    document.documentElement.removeAttribute('data-ki-color-scheme');
  });

  it('S13 opts the user agent into the scheme the tokens follow, with no page contract', async () => {
    await mountBare('ki-card');

    expect(
      getComputedStyle(document.documentElement).colorScheme,
      'the token stylesheet alone must declare color-scheme on the root',
    ).toBe('light dark');
  });

  it('lets a single-scheme page pin the user agent alongside the tokens', async () => {
    await mountBare('ki-card');

    for (const scheme of ['light', 'dark'] as const) {
      document.documentElement.setAttribute('data-ki-color-scheme', scheme);
      expect(
        getComputedStyle(document.documentElement).colorScheme,
        `data-ki-color-scheme="${scheme}" must pin the user agent too, not just the tokens`,
      ).toBe(scheme);
    }
    document.documentElement.removeAttribute('data-ki-color-scheme');
  });
});

describe('page contract', () => {
  const PAGE_CONTRACT_STYLE_ID = 'bare-page-contract';

  function loadPageContract(): void {
    if (document.getElementById(PAGE_CONTRACT_STYLE_ID)) {
      return;
    }
    const style = document.createElement('style');
    style.id = PAGE_CONTRACT_STYLE_ID;
    style.textContent = pageContractCss;
    document.head.append(style);
  }

  afterAll(() => {
    document.getElementById(PAGE_CONTRACT_STYLE_ID)?.remove();
  });

  it('leaves the colour scheme to the token stylesheet', async () => {
    await mountBare('ki-card');
    const before = getComputedStyle(document.documentElement).colorScheme;

    loadPageContract();

    expect(pageContractCss, 'the page contract must not declare color-scheme').not.toMatch(
      /color-scheme/u,
    );
    expect(getComputedStyle(document.documentElement).colorScheme).toBe(before);
  });

  it('paints the page from tokens instead of leaving the user agent canvas', async () => {
    await mountBare('ki-card');
    // An earlier case may have loaded the page contract: start from a bare page.
    document.getElementById(PAGE_CONTRACT_STYLE_ID)?.remove();
    const userAgentFamily = getComputedStyle(document.documentElement).fontFamily;
    loadPageContract();
    const root = getComputedStyle(document.documentElement);

    expect(root.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(root.backgroundColor).not.toBe(root.color);
    expect(normalizeFamily(root.fontFamily)).not.toBe(normalizeFamily(userAgentFamily));
  });
});

/**
 * Legibility of every rendered string, measured on the page the library
 * actually promises: token stylesheet plus the opt-in page contract, in both
 * schemes. Text colour and the backdrop behind it are read from the live flat
 * tree — through shadow boundaries — and composited, so a component that paints
 * its own surface is measured against THAT surface and not against the page.
 *
 * Measured rather than inferred from CSS. The static rule the audit proposed —
 * "no rule declares `background` without a sibling `color`" — flags 29 rules on
 * this HEAD, and almost all are decorative layers that correctly set no colour
 * (scrollbar thumbs, the dialog backdrop, status dots, switch tracks), two of
 * which resolve to a transparent token anyway. Reading pixels has no such
 * false positives.
 *
 * The page contract is optional for legibility: the last block below measures
 * the same thing with the token stylesheet ALONE under a dark system
 * preference (S13). That combination used to render 14 of 29 components
 * white-on-white — the tokens flipped to dark, every component correctly
 * painted its dark-scheme foreground, and the user agent kept a white canvas
 * because `color-scheme` was declared only by the page contract.
 */
function illegibleStrings(wrapper: HTMLElement): string[] {
  const native = userAgentControls(wrapper);
  return (
    textBearing(wrapper)
      .filter((element) => !native.some((control) => control.contains(element)))
      .map((element) => {
        let contrast: number;
        if (
          element instanceof SVGTextElement ||
          (element instanceof SVGTSpanElement && isSceneSvgText(element))
        ) {
          contrast = svgTextMeasurement(element, canvasColor()).ratio;
        } else {
          const fg = parseRgb(getComputedStyle(element).color);
          const bg = backdropOf(element);
          contrast = ratio(over(fg, bg), bg);
        }
        return {
          ratio: contrast,
          text: element.textContent.trim().slice(0, 30),
          part: element.getAttribute('part') ?? element.localName,
        };
      })
      // Disabled text is exempt (WCAG 1.4.3), the same exemption the token
      // contrast sweep grants.
      .filter((entry) => entry.ratio < TEXT_MIN_RATIO)
      .map((entry) => `${entry.part} "${entry.text}" at ${entry.ratio.toFixed(2)}:1`)
  );
}

describe.each(['light', 'dark'] as const)('bare-page legibility [%s]', (scheme) => {
  const CONTRACT_STYLE_ID = `legibility-contract-${scheme}`;

  beforeAll(() => {
    const style = document.createElement('style');
    style.id = CONTRACT_STYLE_ID;
    style.textContent = pageContractCss;
    document.head.append(style);
  });

  afterAll(() => {
    document.getElementById(CONTRACT_STYLE_ID)?.remove();
  });

  it.each(componentTags)('%s renders every string legibly', async (component) => {
    await withBarePreferences(
      component,
      (wrapper) => {
        expect(
          illegibleStrings(wrapper),
          `${component} renders text below ${String(TEXT_MIN_RATIO)}:1 against the surface behind it`,
        ).toEqual([]);
      },
      scheme,
    );
  });
});

describe('bare-page coherence without the page contract [dark system preference]', () => {
  /**
   * What the user agent paints in one colour scheme: the canvas, and a native
   * control. Read from a probe whose scheme is given explicitly — or, with no
   * scheme, inherited from the page, which is the case under test. Compared
   * against each other rather than against literals, because every engine has
   * its own dark canvas and its own native button.
   */
  function userAgentPaint(scheme?: 'dark' | 'light'): string {
    const host = document.createElement('div');
    if (scheme !== undefined) {
      host.style.colorScheme = scheme;
    }
    const canvas = document.createElement('div');
    canvas.style.backgroundColor = 'Canvas';
    canvas.style.color = 'CanvasText';
    const button = document.createElement('button');
    button.textContent = 'Native';
    host.append(canvas, button);
    document.body.append(host);
    const canvasStyle = getComputedStyle(canvas);
    const buttonStyle = getComputedStyle(button);
    const paint = [
      canvasStyle.backgroundColor,
      canvasStyle.color,
      buttonStyle.backgroundColor,
      buttonStyle.color,
    ].join(' | ');
    host.remove();
    return paint;
  }

  it('S13 paints the page canvas and a native control dark, as the tokens do', async () => {
    await withBarePreferences(
      'ki-card',
      (wrapper) => {
        const card = wrapper.querySelector('ki-card')?.shadowRoot?.querySelector('[part="card"]');
        if (card === null || card === undefined) {
          throw new Error('ki-card must expose its card part');
        }
        const light = userAgentPaint('light');
        const dark = userAgentPaint('dark');

        expect(dark, 'the engine paints the two schemes differently').not.toBe(light);
        expect(
          luminance(parseRgb(getComputedStyle(card).backgroundColor)),
          'the tokens follow the dark system preference',
        ).toBeLessThan(0.2);
        expect(luminance(canvasColor()), 'the page canvas is the dark one').toBeLessThan(0.2);
        expect(
          userAgentPaint(),
          'the page itself — canvas and native controls — is painted in the dark scheme too',
        ).toBe(dark);
      },
      'dark',
    );
  });

  it('S13 measures visible Process labels against the SVG box behind them', async () => {
    await withBarePreferences(
      'ki-scene-process',
      (wrapper) => {
        const box = wrapper
          .querySelector('ki-scene-process')
          ?.shadowRoot?.querySelector<SVGGElement>('[part="b0"]');
        const face = box?.querySelector('rect');
        const label = box?.querySelector('text');
        if (!box || !face || !label) throw new Error('Missing the first Process box and label');

        expect(label.textContent).toBe('Code');
        expect(getComputedStyle(box).opacity).toBe('1');
        expect(illegibleStrings(wrapper)).toEqual([]);

        // Keep CSS color legible against the stage. Only the SVG ink and box
        // fill now match, so an audit of color or the stage alone misses it.
        label.style.color = 'white';
        label.style.fill = 'yellow';
        face.style.fill = 'yellow';
        expect(illegibleStrings(wrapper)).toContain('text "Code" at 1.00:1');

        box.style.opacity = '0';
        expect(illegibleStrings(wrapper)).toEqual([]);
      },
      'dark',
    );
  });

  it.each([
    ['ki-scene-agent-loop', '[part="anst"] tspan'],
    ['ki-scene-key-phrase', '[part="ph"] tspan'],
    ['ki-scene-myth-fact', '[part="r1"] text'],
    ['ki-scene-network', '[part="pa-failure"] text'],
    ['ki-scene-term', '[part="d1"] tspan'],
    ['ki-scene-title-card', '[part="t1"] tspan'],
  ] as const)(
    'S13 %s presents measurable SVG text at the held gallery frame',
    async (tag, selector) => {
      await withBarePreferences(
        tag,
        (wrapper) => {
          const host = [...wrapper.querySelectorAll(tag)].at(-1);
          const label = host?.shadowRoot?.querySelector<SVGTextContentElement>(selector);
          if (!label) throw new Error(`Missing the held SVG label for ${tag}`);
          expect(label.getNumberOfChars(), tag).toBeGreaterThan(0);
          expect(textBearing(wrapper), tag).toContain(label);
          expect(illegibleStrings(wrapper)).toEqual([]);
        },
        'dark',
      );
    },
  );

  it('S13 measures a visible SVG word using fill and ignores an empty reveal', async () => {
    await withBarePreferences(
      'ki-scene-key-phrase',
      (wrapper) => {
        const hosts = wrapper.querySelectorAll('ki-scene-key-phrase');
        const svg = hosts[hosts.length - 1]?.shadowRoot?.querySelector('svg[part="stage"]');
        const span = svg?.querySelector('tspan');
        if (!svg || !span) throw new Error('Missing the Key Phrase text run');
        expect(illegibleStrings(wrapper)).toEqual([]);

        const background = getComputedStyle(svg).backgroundColor;
        span.style.fill = background;
        const label = span.textContent.trim().slice(0, 30);
        expect(illegibleStrings(wrapper)).toContain(`tspan "${label}" at 1.00:1`);
      },
      'dark',
    );

    await withBarePreferences(
      'ki-scene-myth-fact',
      (wrapper) => {
        const svg = wrapper.querySelector('ki-scene-myth-fact')?.shadowRoot;
        const fact = svg?.querySelector<SVGTextElement>('[part="r1"] text');
        if (!fact) throw new Error('Missing the first Myth and Fact reveal');
        expect(hasEmptySceneTextClip(fact)).toBe(true);
        expect(textBearing(wrapper)).not.toContain(fact);
        expect(illegibleStrings(wrapper)).toEqual([]);
      },
      'dark',
    );
  });

  it.each(componentTags)('S13 %s renders every string legibly', async (component) => {
    await withBarePreferences(
      component,
      (wrapper) => {
        expect(
          illegibleStrings(wrapper),
          `${component} renders text below ${String(TEXT_MIN_RATIO)}:1 on a page that loads only the token stylesheet`,
        ).toEqual([]);
      },
      'dark',
    );
  });
});

describe('bare-page state-delta contract', () => {
  // The existing browser assertion for this component is
  // `Math.abs(thumbRect.left - trackRect.left) <= 8`, which is satisfied by a
  // thumb that never moves. A switch whose states are visually identical is
  // not a switch.
  it('ki-switch moves its thumb far enough to read as a state change', async () => {
    await withBarePreferences('ki-switch', async (wrapper) => {
      const host = wrapper.querySelector('ki-switch');
      expect(host).not.toBeNull();
      const thumb = host?.shadowRoot?.querySelector('[part="thumb"]');
      const track = host?.shadowRoot?.querySelector('[part="track"]');
      expect(thumb, 'ki-switch must expose a thumb part').not.toBeNull();
      expect(track, 'ki-switch must expose a track part').not.toBeNull();

      (host as HTMLElement & { checked: boolean }).checked = false;
      await nextFrame();
      const off = (thumb as HTMLElement).getBoundingClientRect();
      const trackBox = (track as HTMLElement).getBoundingClientRect();

      (host as HTMLElement & { checked: boolean }).checked = true;
      await nextFrame();
      await nextFrame();
      const on = (thumb as HTMLElement).getBoundingClientRect();

      const travel = on.left - off.left;
      // Floor taken from the master rather than invented: the MarsUI Toggle
      // (page Toggle 10102:4096, frame Toggle 10023:1125, size md) travels its
      // 22px Pointer by 14px, a ratio of 0.63. Anything at or above 0.6 of the
      // thumb's own width reads as an unmistakable change of side; the 4px the
      // component shipped did not, and the previous assertion
      // (`Math.abs(thumbRect.left - trackRect.left) <= 8`) was satisfied by a
      // thumb that never moved at all.
      const MASTER_TRAVEL_RATIO = 0.6;
      expect(
        travel,
        `ki-switch thumb travels ${String(travel)}px between states; the MarsUI Toggle travels at least ${String(MASTER_TRAVEL_RATIO)} of the thumb's own width`,
      ).toBeGreaterThanOrEqual(off.width * MASTER_TRAVEL_RATIO);

      // A thumb that overflows the track overflows its own control. Asserted
      // as geometric containment at BOTH ends of the travel: the master's
      // pointer is wider than half its track (22px in a 40px track), so the
      // previous formula (width <= track - width) rejected the master itself.
      expect(
        off.left,
        'ki-switch thumb must start inside the track it travels in',
      ).toBeGreaterThanOrEqual(trackBox.left);
      expect(
        on.right,
        'ki-switch thumb must end inside the track it travels in',
      ).toBeLessThanOrEqual(trackBox.right);
    });
  });

  /**
   * `disabled` on the GROUP is written to each member's shadow `<input>`, never
   * to the `ki-radio` host — and every disabled visual in ki-radio.css keys on
   * `:host([disabled])`. So the flag reaches the accessibility tree and the
   * pointer handlers, and reaches nothing a sighted user can see.
   *
   * The existing S19 spec is not wrong, it is simply about something else: it
   * asserts the group ignores selection and exposes `aria-disabled="true"`.
   * Both hold. Neither is appearance.
   */
  it('ki-radio-group renders a disabled group differently from an enabled one', async () => {
    // NOT the gallery fixture: its two groups carry different `value`s, so
    // their signatures differ because a different member is checked. That
    // passes while measuring nothing. These two are identical but for the flag.
    const wrapper = await mountBare('ki-radio-group');
    wrapper.innerHTML = ['', ' disabled']
      .map(
        (flag) =>
          `<ki-radio-group label="Plan"${flag} value="pro"><ki-radio value="basic">Basic</ki-radio><ki-radio value="pro">Pro</ki-radio></ki-radio-group>`,
      )
      .join('');
    await waitForShadowRender(wrapper);
    await nextFrame();
    const groups = [...wrapper.querySelectorAll('ki-radio-group')];
    expect(groups, 'the fixture must mount an enabled and a disabled group').toHaveLength(2);

    const signature = (group: Element): string =>
      [...group.querySelectorAll('ki-radio')]
        .map((radio) => {
          const control = radio.shadowRoot?.querySelector('[part="control"]');
          const host = getComputedStyle(radio);
          const box = control === null || control === undefined ? null : getComputedStyle(control);
          return [
            box?.backgroundColor,
            box?.borderColor,
            box?.opacity,
            host.color,
            host.cursor,
          ].join('|');
        })
        .join('||');

    const [enabled, disabled] = groups;
    expect(
      signature(disabled as Element),
      'a disabled group is indistinguishable from an enabled one: the flag reaches the shadow input and the ARIA tree, but every disabled visual keys on :host([disabled]) and the host never gets it',
    ).not.toBe(signature(enabled as Element));
  });

  /**
   * A pressed appearance that only exists as the WITHDRAWAL of a hover
   * appearance renders nothing at all to a keyboard user, because there was no
   * hover to withdraw. `:active` matches while Space is held on a focused
   * control in every engine, so this needs no pointer emulation and no device.
   *
   * Measured directly before this suite existed: holding Space on a focused
   * ki-button left background, background-image, box-shadow and colour all
   * byte-identical to the focused resting state.
   */
  const pressable = componentTags.filter((tag) => fixtureFor(tag).barePage.keyboardPressed);

  it.each(pressable)('%s changes appearance while held with the keyboard', async (component) => {
    await withBarePreferences(component, async (wrapper) => {
      const host = wrapper.querySelector<HTMLElement>(component);
      expect(host, `${component} must mount`).not.toBeNull();
      if (host === null) {
        return;
      }

      const painted = (): string => {
        const inner =
          host.shadowRoot?.querySelector<HTMLElement>('[part="control"], [part="track"], button') ??
          host;
        const style = getComputedStyle(inner);
        return [style.backgroundColor, style.backgroundImage, style.boxShadow, style.color].join(
          '|',
        );
      };

      // Focus the inner control. Native radios can have tabIndex = -1 in a
      // roving group. A non-native tabIndex = -1 can be a validation focus
      // fallback, like the time picker's slot group, with no press behavior.
      const focusable =
        host.shadowRoot?.querySelector<HTMLElement>(
          'input, button, [tabindex]:not([tabindex="-1"])',
        ) ?? host;
      focusable.focus();
      await nextFrame();
      const focused = painted();

      // `{ }>}` holds the key down; the matching `{/ }` releases it.
      await userEvent.keyboard('{ >}');
      await nextFrame();
      await nextFrame();
      const held = painted();
      await userEvent.keyboard('{/ }');

      expect(
        held,
        `${component} looks identical while a keyboard user is holding it down; a pressed appearance built as the withdrawal of a hover appearance shows nothing to anyone who never hovered`,
      ).not.toBe(focused);
    });
  });
});
