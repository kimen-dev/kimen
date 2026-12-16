import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:026-ki-qr
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
//
// The round-trip contract (FR-001) is verified with an INDEPENDENT decoder:
// the rendered SVG — with its token-resolved computed colors and shape radii
// baked in — is rasterized onto a canvas and decoded with jsQR (a devDep
// that shares no code with the vendored encoder). Byte-exactness is asserted
// through the decoder's raw bytes, not its lossy text guess.
import { render } from '@stencil/core';
import tokensCss from '@kimen/tokens/css?raw';
import jsQR from 'jsqr';
import type { ECIChunk } from 'jsqr/dist/decoder/decodeData';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-qr.js';
import { Payloads } from '../src/components/ki-qr/ki-qr.stories';
import { expectAccessible } from './axe';

type KiQrElement = HTMLElement & { value?: string; label?: string };

const browserCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateReducedMotion: (reducedMotion: 'reduce' | 'no-preference' | null) => Promise<void>;
};

const STYLE_ID = 'ki-qr-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-qr-browser-material3-token-style';

beforeAll(async () => {
  defineCustomElement();
  // Geometry below is measured right after mount: reduced motion disables
  // the gated mount/encode animations (Art. V construction), so every rect
  // is the settled tile — the same determinism the visual harness relies on.
  await browserCommands.emulateReducedMotion('reduce');
});

afterAll(async () => {
  await browserCommands.emulateReducedMotion(null);
});

function ensureTokens(): void {
  if (document.getElementById(STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = tokensCss;
  document.head.appendChild(style);
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.appendChild(style);
}

function landmark(): HTMLElement {
  let main = document.querySelector('main');
  if (!main) {
    main = document.createElement('main');
    document.body.appendChild(main);
  }
  return main;
}

function cleanup(): void {
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
  document.documentElement.removeAttribute('dir');
  document.documentElement.style.removeProperty('--ki-qr-module-radius');
  document.documentElement.style.removeProperty('--ki-qr-finder-radius');
  landmark().replaceChildren();
}

async function waitUntil(condition: () => boolean, what: string): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!condition() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  expect(condition(), what).toBe(true);
}

/** Stencil renders async: wait until the code tile exists (when expected). */
async function mount(
  container: HTMLElement,
  attributes: Record<string, string> = {},
): Promise<KiQrElement> {
  ensureTokens();
  const el = document.createElement('ki-qr') as KiQrElement;
  for (const [name, value] of Object.entries(attributes)) {
    el.setAttribute(name, value);
  }
  container.appendChild(el);
  await customElements.whenDefined('ki-qr');
  // A rendered ki-qr either shows its code tile or resolves to the clean
  // empty state (aria-hidden host) — absent/empty/overflowing values.
  await waitUntil(
    () =>
      Boolean(el.shadowRoot?.querySelector('[part="code"]')) ||
      el.getAttribute('aria-hidden') === 'true',
    'ki-qr did not render',
  );
  return el;
}

function codeOf(el: KiQrElement): SVGSVGElement {
  const svg = el.shadowRoot?.querySelector<SVGSVGElement>('svg[part="code"]');
  expect(svg).toBeTruthy();
  if (!svg) {
    throw new Error('ki-qr did not render its code');
  }
  return svg;
}

/** WCAG relative luminance of a computed rgb()/rgba() color. */
function luminanceOf(color: string): number {
  const parts = /rgba?\((\d+),\s*(\d+),\s*(\d+)/.exec(color);
  expect(parts, `parseable color: ${color}`).toBeTruthy();
  if (!parts) {
    throw new Error(`Unparseable color: ${color}`);
  }
  const channel = (raw: string): number => {
    const c = Number.parseInt(raw, 10) / 255;
    return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  };
  const [, r, g, b] = parts;
  return 0.2126 * channel(r ?? '0') + 0.7152 * channel(g ?? '0') + 0.0722 * channel(b ?? '0');
}

function contrastRatio(foreground: string, background: string): number {
  const lighter = Math.max(luminanceOf(foreground), luminanceOf(background));
  const darker = Math.min(luminanceOf(foreground), luminanceOf(background));
  return (lighter + 0.05) / (darker + 0.05);
}

const RASTER = 640;
const MARGIN = 64;

/**
 * Independent round-trip decode of the RENDERED code (FR-001): the shadow
 * SVG is cloned with every rect's token-resolved computed paint and radius
 * baked in as attributes, rasterized over the tile color, and read back
 * with jsQR. Returns the decoder's full verdict (bytes, segment chunks),
 * or null.
 */
async function decodeRenderedRaw(el: KiQrElement): Promise<ReturnType<typeof jsQR>> {
  const svg = el.shadowRoot?.querySelector<SVGSVGElement>('svg[part="code"]');
  if (!svg) {
    return null;
  }
  const clone = svg.cloneNode(true) as SVGSVGElement;
  const sources = Array.from(svg.querySelectorAll('rect'));
  const targets = Array.from(clone.querySelectorAll('rect'));
  sources.forEach((rect, index) => {
    const style = getComputedStyle(rect);
    const target = targets[index];
    if (!target) {
      return;
    }
    target.setAttribute('fill', style.fill);
    target.setAttribute('stroke', style.stroke);
    target.setAttribute('stroke-width', style.strokeWidth);
    target.setAttribute('rx', String(Number.parseFloat(style.rx) || 0));
  });
  clone.setAttribute('width', String(RASTER));
  clone.setAttribute('height', String(RASTER));
  clone.setAttribute('xmlns', 'http://www.w3.org/2000/svg');
  const url = URL.createObjectURL(
    new Blob([new XMLSerializer().serializeToString(clone)], { type: 'image/svg+xml' }),
  );
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const canvas = document.createElement('canvas');
    canvas.width = RASTER + 2 * MARGIN;
    canvas.height = RASTER + 2 * MARGIN;
    const context = canvas.getContext('2d');
    if (!context) {
      return null;
    }
    context.fillStyle = getComputedStyle(svg).backgroundColor;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.drawImage(image, MARGIN, MARGIN, RASTER, RASTER);
    const pixels = context.getImageData(0, 0, canvas.width, canvas.height);
    return jsQR(pixels.data, pixels.width, pixels.height);
  } finally {
    URL.revokeObjectURL(url);
  }
}

/** The decoded payload as UTF-8 text (the byte-exact channel), or null. */
async function decodeRendered(el: KiQrElement): Promise<string | null> {
  const found = await decodeRenderedRaw(el);
  return found ? new TextDecoder().decode(new Uint8Array(found.binaryData)) : null;
}

describe('ki-qr', () => {
  it('S1 decodes back to exactly the declared value, tokens-only, for every Examples payload', async () => {
    cleanup();
    // The Examples table of the approved feature: URL, Latin accents plus
    // punctuation, CJK, emoji plus a non-ASCII numero sign — byte-exact.
    const values = [
      'https://onmars.dev',
      'Reunión mañana — Zúrich',
      'こんにちは世界',
      'Ticket 🎫 №42',
    ];
    for (const value of values) {
      const el = await mount(landmark(), { value, label: 'Open on your phone' });
      const found = await decodeRenderedRaw(el);
      expect(
        found ? new TextDecoder().decode(new Uint8Array(found.binaryData)) : null,
        `round trip of ${value}`,
      ).toBe(value);
      // Non-ASCII payloads must declare their bytes to real scanners: the
      // UTF-8 ECI designator (assignment 26) precedes the byte segment so
      // spec-compliant readers decode the declared string instead of an
      // ISO-8859-1 misreading; pure ASCII reads identically under every
      // interpretation and stays designator-free (FR-001).
      const needsEci = Array.from(new TextEncoder().encode(value)).some((byte) => byte >= 0x80);
      const eciChunk = found?.chunks.find(
        (chunk): chunk is ECIChunk => (chunk.type as string) === 'eci',
      );
      expect(eciChunk?.assignmentNumber, `UTF-8 ECI designator of ${value}`).toBe(
        needsEci ? 26 : undefined,
      );
      el.remove();
    }

    // What a scanner needs from the rendered tile (FR-006, FR-010): a square
    // symbol, a quiet zone and a dark-on-light pair at scanner-safe non-text
    // contrast.
    const el = await mount(landmark(), { value: 'https://onmars.dev', label: 'Open' });
    const code = codeOf(el);
    const rect = code.getBoundingClientRect();
    expect(rect.width).toBeGreaterThan(0);
    expect(rect.height).toBe(rect.width);
    const style = getComputedStyle(code);
    // The quiet zone never drops under the four modules scanners assume
    // (ISO/IEC 18004): this version-2 symbol has 25 modules a side.
    const padding = Number.parseFloat(style.paddingBlockStart);
    const moduleSize = (rect.width - 2 * padding) / 25;
    expect(padding / moduleSize).toBeCloseTo(4, 1);
    const module = code.querySelector('.module');
    expect(module).toBeTruthy();
    if (!module) {
      throw new Error('ki-qr rendered no modules');
    }
    const moduleStyle = getComputedStyle(module);
    expect(luminanceOf(style.backgroundColor)).toBeGreaterThan(luminanceOf(moduleStyle.fill));
    expect(contrastRatio(moduleStyle.fill, style.backgroundColor)).toBeGreaterThanOrEqual(3);
    // Seam closure: the masters export the symbol as ONE merged vector with
    // zero seams between touching modules, so each module rect carries a
    // same-ink 0.5-user-unit stroke (1/16 module of overlap per shared
    // edge) that closes the antialiasing hairlines inside dark clusters.
    expect(moduleStyle.stroke).toBe(moduleStyle.fill);
    expect(Number.parseFloat(moduleStyle.strokeWidth)).toBeCloseTo(0.5, 5);
  });

  it('S2 re-encodes the code when the value changes', async () => {
    cleanup();
    const el = await mount(landmark(), { value: 'https://onmars.dev', label: 'Open' });
    expect(await decodeRendered(el)).toBe('https://onmars.dev');
    const signature = (): string =>
      Array.from(codeOf(el).querySelectorAll('.module'))
        .map((module) => `${module.getAttribute('x') ?? ''},${module.getAttribute('y') ?? ''}`)
        .join(';');
    const before = signature();

    el.setAttribute('value', 'https://onmars.dev/pricing');
    await waitUntil(() => signature() !== before, 'the code did not re-encode');

    expect(await decodeRendered(el)).toBe('https://onmars.dev/pricing');
  });

  it('S3 renders nothing, exposes nothing and breaks nothing without a value', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Open on your phone' });
    expect(el.shadowRoot?.querySelector('svg')).toBeNull();
    expect(el.getAttribute('aria-hidden')).toBe('true');
    expect(el.getAttribute('role')).toBeNull();

    // The page around it keeps rendering and auditing clean.
    await expectAccessible(document.body);
  });

  it('S4 renders the default appearance under an unrecognized shape attribute and still decodes', async () => {
    cleanup();
    const control = await mount(landmark(), { value: 'https://onmars.dev', label: 'Open' });
    const controlViewBox = codeOf(control).getAttribute('viewBox');
    const controlModule = codeOf(control).querySelector('.module');
    const controlPaint = controlModule ? getComputedStyle(controlModule) : null;
    const controlAppearance = [controlPaint?.rx, controlPaint?.fill];
    expect(controlModule).toBeTruthy();
    control.remove();

    const el = await mount(landmark(), {
      value: 'https://onmars.dev',
      label: 'Open',
      shape: 'circle',
      type: 'round',
      variant: 'dots',
    });

    // Unknown vocabulary from another design system matches no code path
    // and no selector: same anatomy, same module shape and ink as the control.
    expect(codeOf(el).getAttribute('viewBox')).toBe(controlViewBox);
    const module = codeOf(el).querySelector('.module');
    expect(module).toBeTruthy();
    if (!module) {
      throw new Error('ki-qr rendered no modules');
    }
    expect([getComputedStyle(module).rx, getComputedStyle(module).fill]).toEqual(controlAppearance);
    expect(await decodeRendered(el)).toBe('https://onmars.dev');
  });

  it('S5 adds no keyboard stop between two buttons', async () => {
    cleanup();
    const previous = document.createElement('button');
    previous.textContent = 'Copy link';
    landmark().appendChild(previous);
    const el = await mount(landmark(), { value: 'https://onmars.dev', label: 'Open' });
    const next = document.createElement('button');
    next.textContent = 'Done';
    landmark().appendChild(next);

    previous.focus();
    expect(document.activeElement).toBe(previous);
    await userEvent.keyboard('{Tab}');

    expect(document.activeElement).toBe(next);
    expect(el.contains(document.activeElement)).toBe(false);
    expect(el.shadowRoot?.activeElement ?? null).toBeNull();
  });

  it('S6 exposes exactly one image named by the purpose-stating label', async () => {
    cleanup();
    const el = await mount(landmark(), {
      value: 'https://onmars.dev',
      label: 'Open onmars.dev on your phone',
    });
    el.id = 's6-qr';

    // The REAL computed accessibility tree (Playwright ariaSnapshot): one
    // image with the purpose-stating name, no interactive role or state,
    // nothing exposed below it.
    const snapshot = await browserCommands.ariaSnapshot('#s6-qr');
    expect(snapshot.trim()).toBe('- img "Open onmars.dev on your phone"');

    await expectAccessible(document.body);
  });

  it('S7 names the image with the encoded value when no label exists', async () => {
    cleanup();
    const el = await mount(landmark(), { value: 'https://onmars.dev' });
    el.id = 's7-qr';

    const snapshot = await browserCommands.ariaSnapshot('#s7-qr');
    expect(snapshot.trim()).toBe('- img "https://onmars.dev"');
  });

  it('S8 restyles through material3 tokens alone and keeps decoding', async () => {
    cleanup();
    ensureTokens();
    const onmars = await mount(landmark(), { value: 'https://onmars.dev', label: 'Open' });
    const onmarsRadius = getComputedStyle(codeOf(onmars)).borderRadius;
    const markup = onmars.outerHTML;
    onmars.remove();

    ensureMaterial3Tokens();
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    const el = await mount(landmark(), { value: 'https://onmars.dev', label: 'Open' });

    expect(el.outerHTML).toBe(markup);
    // The theme decisions (no M3 QR artifact exists), read off the render: a
    // 12dp rounded tile where onmars draws another radius, a quiet zone of at
    // least 16dp, and the same scanner-safe dark-on-light pair.
    const code = codeOf(el);
    const style = getComputedStyle(code);
    expect(Number.parseFloat(style.borderRadius)).toBe(12);
    expect(style.borderRadius).not.toBe(onmarsRadius);
    expect(Number.parseFloat(style.paddingBlockStart)).toBeGreaterThanOrEqual(16);
    const module = code.querySelector('.module');
    expect(module).toBeTruthy();
    if (!module) {
      throw new Error('ki-qr rendered no modules');
    }
    expect(
      contrastRatio(getComputedStyle(module).fill, style.backgroundColor),
    ).toBeGreaterThanOrEqual(3);

    expect(await decodeRendered(el)).toBe('https://onmars.dev');
    await expectAccessible(document.body);
  });

  it('S9 rounds the modules through the shape tokens alone and keeps decoding', async () => {
    cleanup();
    const el = await mount(landmark(), { value: 'https://onmars.dev', label: 'Open' });
    const module = codeOf(el).querySelector('.module');
    expect(module).toBeTruthy();
    if (!module) {
      throw new Error('ki-qr rendered no modules');
    }
    expect(Number.parseFloat(getComputedStyle(module).rx)).toBe(0);

    // The documented round values (design-extraction §5): half a module
    // for the dots, the measured 2.25-module outer ring for the finders.
    document.documentElement.style.setProperty('--ki-qr-module-radius', '4px');
    document.documentElement.style.setProperty('--ki-qr-finder-radius', '14px');

    // The render caps the module radius at 3 of the 8 module units: at the
    // documented half-module value the dots become tangent circles, adjacent
    // dark modules connect at a single point, and the contiguous scanline
    // runs decoders need are severed (measured: jsQR reads rx 3, never
    // rx 3.5+; the Figma master sidesteps it by exporting a seamless Union).
    expect(Number.parseFloat(getComputedStyle(module).rx)).toBe(3);
    const finder = codeOf(el).querySelector('.finder');
    expect(finder).toBeTruthy();
    if (!finder) {
      throw new Error('ki-qr rendered no finders');
    }
    expect(Number.parseFloat(getComputedStyle(finder).rx)).toBe(14);
    expect(await decodeRendered(el)).toBe('https://onmars.dev');
  });

  it('S10 stays scannable under a forced dark scheme: dark modules on a light tile that still decode', async () => {
    cleanup();
    document.documentElement.setAttribute('data-ki-color-scheme', 'dark');
    const el = await mount(landmark(), {
      value: 'https://onmars.dev',
      label: 'Open on your phone',
    });
    const code = codeOf(el);
    const module = code.querySelector('.module');
    if (!module) {
      throw new Error('ki-qr rendered no modules');
    }

    // The theme keeps the code scheme-stable on purpose (FR-010): a scanner
    // needs dark modules on a light tile whatever the page around it does.
    const moduleColor = getComputedStyle(module).fill;
    const tileColor = getComputedStyle(code).backgroundColor;
    expect(luminanceOf(tileColor)).toBeGreaterThan(luminanceOf(moduleColor));
    expect(contrastRatio(moduleColor, tileColor)).toBeGreaterThanOrEqual(3);
    expect(await decodeRendered(el)).toBe('https://onmars.dev');
  });

  it('S11 never mirrors in a right-to-left document and still decodes', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = await mount(landmark(), { value: 'https://onmars.dev', label: 'افتح' });

    // The matrix is orientation-fixed: the (0,0) finder stays at the
    // physical top-LEFT of the tile even in RTL (zero direction code).
    const finders = Array.from(codeOf(el).querySelectorAll('.finder'));
    expect(finders).toHaveLength(3);
    const [topLeft, topRight] = finders.map((finder) => finder.getBoundingClientRect());
    expect(topLeft).toBeTruthy();
    expect(topRight).toBeTruthy();
    if (!topLeft || !topRight) {
      throw new Error('ki-qr rendered no finder pair');
    }
    expect(topLeft.left).toBeLessThan(topRight.left);
    expect(topLeft.top).toBe(topRight.top);

    expect(await decodeRendered(el)).toBe('https://onmars.dev');
    document.documentElement.removeAttribute('dir');
  });

  it('S12 fails soft when the value exceeds the densest symbol capacity', async () => {
    cleanup();
    // 2,332 bytes: one past the byte-mode capacity of version 40 level M.
    const el = await mount(landmark(), { value: 'x'.repeat(2332), label: 'Open' });

    expect(el.shadowRoot?.querySelector('svg')).toBeNull();
    expect(el.getAttribute('aria-hidden')).toBe('true');

    await expectAccessible(document.body);
  });
});

it.each([320, 1000])('keeps all three Payloads symbols within the %dpx canvas', async (width) => {
  ensureTokens();
  const canvas = document.createElement('div');
  canvas.style.cssText = `inline-size:${String(width)}px; display:flex; justify-content:center`;
  const story = document.createElement('div');
  story.style.paddingInline = '1rem';
  canvas.append(story);
  landmark().append(canvas);
  try {
    render(Payloads.render(), story);
    const tiles = [...story.querySelectorAll('ki-qr')];
    expect(tiles).toHaveLength(3);
    const { left, right } = canvas.getBoundingClientRect();
    for (const tile of tiles) {
      await expect.poll(() => tile.shadowRoot?.querySelector('svg')).toBeTruthy();
      const symbol = tile.getBoundingClientRect();
      expect(symbol.left).toBeGreaterThanOrEqual(left);
      expect(symbol.right).toBeLessThanOrEqual(right);
    }
  } finally {
    canvas.remove();
  }
});
