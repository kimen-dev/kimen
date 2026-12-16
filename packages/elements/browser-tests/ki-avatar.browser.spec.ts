import material3Css from '@kimen/tokens/css/material3?raw';
import onmarsFontsCss from '@kimen/tokens/css/onmars-fonts.css?inline';
// @spec:019-ki-avatar
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-avatar.js';
import { defineCustomElement as defineCounter } from '../dist/components/ki-counter.js';
import { defineCustomElement as defineStatus } from '../dist/components/ki-status.js';
import { expectAccessible } from './axe';
import { repaintedUnderForcedDark } from './color-scheme';
import { alphaOf, applyTextSpacing, paintContrast } from './contracts';
import { liveDemoMarkup } from './doc-example-markdown';

type KiAvatarElement = HTMLElement & {
  label?: string;
  src?: string;
  initials?: string;
  size: string;
};

const browserCommands = commands as unknown as {
  emulateReducedMotion: (reducedMotion: 'reduce' | 'no-preference' | null) => Promise<void>;
};

const STYLE_ID = 'ki-avatar-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-avatar-browser-material3-token-style';
const FONT_STYLE_ID = 'ki-avatar-browser-font-style';
const AVATAR_SIZES = ['xxs', 'xs', 'sm', 'md', 'lg', 'xl'] as const;
const BROKEN_PORTRAIT = 'data:image/png;base64,broken';

beforeAll(() => {
  defineCustomElement();
  defineCounter();
  defineStatus();
});

/** A guaranteed-valid portrait produced locally: no network, no fixtures. */
function portraitDataUri(): string {
  const canvas = document.createElement('canvas');
  canvas.width = 8;
  canvas.height = 8;
  const context = canvas.getContext('2d');
  if (!context) {
    throw new Error('canvas 2d context unavailable');
  }
  context.fillStyle = '#845abe';
  context.fillRect(0, 0, 8, 8);
  return canvas.toDataURL('image/png');
}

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

/** The onmars body family a consumer loads, so text widths match every OS. */
async function ensureThemeFont(): Promise<void> {
  if (!document.getElementById(FONT_STYLE_ID)) {
    const style = document.createElement('style');
    style.id = FONT_STYLE_ID;
    style.textContent = onmarsFontsCss;
    document.head.appendChild(style);
  }
  expect(await document.fonts.load('600 11px "Instrument Sans"')).toHaveLength(1);
}

function initialsOf(el: KiAvatarElement): Element {
  const initials = el.shadowRoot?.querySelector('[part="initials"]');
  if (!initials) {
    throw new Error('ki-avatar did not render its initials');
  }
  return initials;
}

/** The painted text run, letter spacing included. */
function runOf(initials: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(initials);
  return range.getBoundingClientRect();
}

/**
 * How far any box inside the avatar that clips its overflow cuts into the
 * initials, in px. Geometry, not scrollWidth: engines round a centered
 * overflow differently (WebKit counts the whole run, Blink and Gecko only the
 * end-side half), and a cut is a cut on every engine.
 */
function initialsCut(el: KiAvatarElement): number {
  const initials = initialsOf(el);
  const run = runOf(initials);
  const clips = (value: string): boolean => value === 'hidden' || value === 'clip';
  let cut = 0;
  for (let node: Element | null = initials; node !== null; node = node.parentElement) {
    const style = getComputedStyle(node);
    const box = node.getBoundingClientRect();
    // The clip edge is the padding box: the border box less its borders.
    const left = box.left + Number.parseFloat(style.borderLeftWidth);
    const right = box.right - Number.parseFloat(style.borderRightWidth);
    const top = box.top + Number.parseFloat(style.borderTopWidth);
    const bottom = box.bottom - Number.parseFloat(style.borderBottomWidth);
    if (clips(style.overflowX)) {
      cut = Math.max(cut, left - run.left, run.right - right);
    }
    if (clips(style.overflowY)) {
      cut = Math.max(cut, top - run.top, run.bottom - bottom);
    }
  }
  return cut;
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
  landmark().replaceChildren();
}

async function nextFrame(): Promise<void> {
  await new Promise((resolve) => requestAnimationFrame(resolve));
}

async function until(condition: () => boolean): Promise<void> {
  const deadline = Date.now() + 2000;
  while (!condition() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

/** Stencil renders async: wait until the avatar part exists. */
async function mount(
  container: HTMLElement,
  attributes: Partial<Record<'label' | 'src' | 'initials' | 'size', string>> = {},
): Promise<KiAvatarElement> {
  ensureTokens();
  const el = document.createElement('ki-avatar') as KiAvatarElement;
  for (const [name, value] of Object.entries(attributes)) {
    el.setAttribute(name, value);
  }
  container.appendChild(el);
  await customElements.whenDefined('ki-avatar');
  await until(() => Boolean(el.shadowRoot?.querySelector('[part="avatar"]')));
  return el;
}

function boxOf(el: KiAvatarElement): HTMLElement {
  const box = el.shadowRoot?.querySelector<HTMLElement>('[part="avatar"]');
  expect(box).toBeTruthy();
  if (!box) {
    throw new Error('ki-avatar did not render its box');
  }
  return box;
}

async function addPresence(avatar: KiAvatarElement, slot: 'counter' | 'status', label = 'Online') {
  const marker = document.createElement(`ki-${slot}`);
  marker.slot = slot;
  if (slot === 'counter') marker.setAttribute('dot', '');
  else marker.setAttribute('label', label);
  avatar.append(marker);
  const part = slot === 'counter' ? 'indicator' : 'dot';
  await expect.poll(() => marker.shadowRoot?.querySelector(`[part="${part}"]`)).toBeTruthy();
  return marker;
}

describe('ki-avatar', () => {
  // Design-system review 2026-11-20, item 4: a list of people must not read as
  // a list of selected items, so onmars fills the avatar with a neutral surface.
  it('fills the onmars avatar with the neutral s3 surface, not the selection tint', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Ana García', initials: 'AG' });
    const probe = document.createElement('span');
    landmark().append(probe);
    const fill = (token: string): string => {
      probe.style.backgroundColor = `var(${token})`;
      return getComputedStyle(probe).backgroundColor;
    };

    expect(getComputedStyle(boxOf(el)).backgroundColor).toBe(fill('--ki-surface-s3'));
    expect(getComputedStyle(boxOf(el)).backgroundColor).not.toBe(
      fill('--ki-surface-primary-low-em'),
    );
  });

  it('S1 shows the loaded portrait covering the themed avatar box', async () => {
    cleanup();
    const el = await mount(landmark(), {
      label: 'Ana García',
      src: portraitDataUri(),
      initials: 'AG',
    });
    const image = el.shadowRoot?.querySelector<HTMLImageElement>('[part="image"]');
    expect(image).toBeTruthy();
    if (!image) {
      throw new Error('portrait did not render');
    }
    await until(() => image.complete && image.naturalWidth > 0);

    expect(image.naturalWidth).toBeGreaterThan(0);
    const box = boxOf(el).getBoundingClientRect();
    // The default medium avatar is a 40px box (MarsUI Avatar md).
    expect(box.width).toBe(40);
    // The portrait fills the shape; initials and figure stay out of the tree.
    expect(image.getBoundingClientRect().width).toBeCloseTo(box.width, 0);
    expect(el.shadowRoot?.querySelector('[part="initials"]')).toBeNull();
    expect(el.shadowRoot?.querySelector('[part="icon"]')).toBeNull();
  });

  // A portrait is decoration next to a name: it must never compete with the
  // page for the network or the main thread. Lazy fetching is also what keeps
  // an avatar nobody can see (a member behind an avatar group's cap) from
  // downloading its image at all — asserted in the group suite.
  it('fetches the portrait lazily and decodes it off the main thread', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Ana García', src: portraitDataUri() });
    const image = el.shadowRoot?.querySelector<HTMLImageElement>('[part="image"]');

    expect(image?.getAttribute('loading')).toBe('lazy');
    expect(image?.getAttribute('decoding')).toBe('async');
  });

  it('S2 falls back to the initials on a failing portrait with no broken-image artifact', async () => {
    cleanup();
    const el = await mount(landmark(), {
      label: 'Ana García',
      src: BROKEN_PORTRAIT,
      initials: 'AG',
    });
    await until(() => Boolean(el.shadowRoot?.querySelector('[part="initials"]')));

    expect(el.shadowRoot?.querySelector('[part="initials"]')?.textContent).toBe('AG');
    expect(el.shadowRoot?.querySelector('[part="image"]')).toBeNull();
    // The swap never changes the avatar size (FR-001).
    expect(boxOf(el).getBoundingClientRect().width).toBe(40);
  });

  // Release v0.1.2 (Linux WebKit): the ki-chip gallery's xxs "AG" avatar, set
  // in the system fallback face, ran 20.2px wide in its 18px circle under the
  // WCAG 1.4.12 text-spacing overrides, and the circle's overflow clip cut
  // 1.1px off each side. The clip exists for the portrait alone: the
  // component never truncates initials (FR-003), whatever their width.
  it('never clips its initials, even past the circle under the 1.4.12 text spacing', async () => {
    cleanup();
    await ensureThemeFont();
    const avatars: KiAvatarElement[] = [];
    for (const size of AVATAR_SIZES) {
      avatars.push(await mount(landmark(), { label: 'Wanda Maximoff', initials: 'WM', size }));
    }
    const restore = applyTextSpacing(landmark());
    try {
      await nextFrame();
      await nextFrame();
      const smallest = avatars[0];
      if (!smallest) {
        throw new Error('no avatar mounted');
      }

      // Two wide capitals with the user's spacing outgrow the 20px circle...
      expect(runOf(initialsOf(smallest)).width).toBeGreaterThan(boxOf(smallest).clientWidth);
      // ...and the avatar still cuts none of them, at any size.
      expect(
        avatars
          .filter((avatar) => initialsCut(avatar) > 0.5)
          .map(
            (avatar) =>
              `${avatar.getAttribute('size') ?? ''}: ${initialsCut(avatar).toFixed(2)}px cut`,
          ),
      ).toEqual([]);
    } finally {
      restore();
    }
  });

  it('S3 shows the built-in generic figure without portrait and initials', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Guest' });
    const icon = el.shadowRoot?.querySelector<SVGElement>('[part="icon"]');
    expect(icon).toBeTruthy();
    if (!icon) {
      throw new Error('generic figure did not render');
    }
    expect(icon.getBoundingClientRect().width).toBe(20);
    // Visible: the figure reads against the avatar surface (WCAG 1.4.11).
    expect(
      paintContrast(getComputedStyle(icon).color, getComputedStyle(boxOf(el)).backgroundColor),
    ).toBeGreaterThanOrEqual(3);
  });

  it('fades each fallback step in through an opacity-only transition gated by reduced motion', async () => {
    cleanup();
    await browserCommands.emulateReducedMotion('no-preference');
    const el = await mount(landmark(), {
      label: 'Ana García',
      src: portraitDataUri(),
      initials: 'AG',
    });
    const image = el.shadowRoot?.querySelector<HTMLElement>('[part="image"]');
    expect(image).toBeTruthy();
    if (!image) {
      throw new Error('portrait did not render');
    }
    // Opacity ALONE transitions (motion tokens): the silent-fallback
    // contract keeps layout and the surface beneath untouched (FR-001).
    expect(getComputedStyle(image).transitionProperty).toBe('opacity');
    expect(Number.parseFloat(getComputedStyle(image).transitionDuration)).toBeGreaterThan(0);

    // Under reduced motion the gate removes the transition entirely: every
    // fallback step appears instantly (Art. V by construction).
    await browserCommands.emulateReducedMotion('reduce');
    expect(getComputedStyle(image).transitionProperty).toBe('all');
    expect(Number.parseFloat(getComputedStyle(image).transitionDuration)).toBe(0);
    await browserCommands.emulateReducedMotion(null);
  });

  it('S4 renders an unrecognized size at the default medium metrics', async () => {
    cleanup();
    const unknown = await mount(landmark(), { label: 'Ana García', initials: 'AG', size: 'mega' });
    const medium = await mount(landmark(), { label: 'Ana García', initials: 'AG', size: 'md' });
    expect(boxOf(unknown).getBoundingClientRect().width).toBe(
      boxOf(medium).getBoundingClientRect().width,
    );
    expect(getComputedStyle(boxOf(unknown)).fontSize).toBe(
      getComputedStyle(boxOf(medium)).fontSize,
    );

    // The recognized ramp keeps its own metrics: 20px xxs, 56px xl.
    const smallest = await mount(landmark(), { label: 'Ana García', initials: 'A', size: 'xxs' });
    expect(boxOf(smallest).getBoundingClientRect().width).toBe(20);
    const largest = await mount(landmark(), { label: 'Ana García', initials: 'AG', size: 'xl' });
    expect(boxOf(largest).getBoundingClientRect().width).toBe(56);
    expect(getComputedStyle(boxOf(largest)).fontSize).toBe('18px');
  });

  it('S8 exposes a labeled avatar as one named image with no interactive role', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Ana García', initials: 'AG' });
    await expect.element(page.getByRole('img', { name: 'Ana García' })).toBeVisible();
    expect(el.getAttribute('tabindex')).toBeNull();

    await expectAccessible(document.body);
  });

  it('S9 keeps an unlabeled avatar out of the accessibility tree beside the visible name', async () => {
    cleanup();
    const row = document.createElement('p');
    landmark().appendChild(row);
    const el = await mount(row, { initials: 'AG' });
    const text = document.createElement('span');
    text.textContent = 'Ana García';
    row.appendChild(text);

    expect(boxOf(el).getAttribute('aria-hidden')).toBe('true');
    await expect.element(page.getByRole('img')).not.toBeInTheDocument();
    expect(row.textContent).toContain('Ana García');

    await expectAccessible(document.body);
  });

  it.each(['ltr', 'rtl'] as const)(
    'S16 places both presence dots on the avatar edge in %s',
    async (dir) => {
      cleanup();
      await browserCommands.emulateReducedMotion('reduce');
      try {
        const row = document.createElement('div');
        row.dir = dir;
        landmark().append(row);
        const direction = dir === 'ltr' ? 1 : -1;

        for (const slot of ['counter', 'status'] as const) {
          for (const size of AVATAR_SIZES) {
            const avatar = await mount(row, { initials: 'AG', size });
            const marker = await addPresence(avatar, slot);
            const box = boxOf(avatar).getBoundingClientRect();
            const dot = marker.getBoundingClientRect();
            const x = direction * (dot.left + dot.width / 2 - (box.left + box.width / 2));
            const y = dot.top + dot.height / 2 - (box.top + box.height / 2);
            const distanceFromEdge = Math.hypot(x, y) - box.width / 2;
            expect(Math.abs(distanceFromEdge), `${slot} ${size} circle`).toBeLessThanOrEqual(0.5);
            expect(Math.abs(x - y), `${slot} ${size} diagonal`).toBeLessThanOrEqual(0.5);
            expect(y).toBeGreaterThan(0);

            avatar.style.setProperty('--ki-avatar-radius', '0px');
            const squareDot = marker.getBoundingClientRect();
            expect(squareDot.bottom).toBeCloseTo(box.bottom);
            if (dir === 'ltr') expect(squareDot.right).toBeCloseTo(box.right);
            else expect(squareDot.left).toBeCloseTo(box.left);
          }
        }
      } finally {
        await browserCommands.emulateReducedMotion(null);
        cleanup();
      }
    },
  );

  it('S17 exposes labeled statuses independently of the avatar name', async () => {
    cleanup();
    const named = await mount(landmark(), { label: 'Ana García', initials: 'AG' });
    const decorative = await mount(landmark(), { initials: 'SB' });
    await addPresence(named, 'status');
    await addPresence(decorative, 'status', 'Busy');

    for (const name of ['Ana García', 'Online', 'Busy']) {
      await expect.element(page.getByRole('img', { name })).toBeVisible();
    }
    await expectAccessible(document.body);
  });

  it('S12 honors a forced dark scheme: the avatar surface repaints', async () => {
    cleanup();
    const el = await mount(landmark(), { label: 'Ana García', initials: 'AG' });

    expect(await repaintedUnderForcedDark(el)).toContain('avatar');
  });

  it('S11 restyles shape, colors and metrics through material3 tokens alone', async () => {
    cleanup();
    ensureTokens();
    const onmars = await mount(landmark(), { label: 'Ana García', initials: 'AG' });
    const onmarsBorder = getComputedStyle(boxOf(onmars)).borderColor;
    const onmarsSurface = getComputedStyle(boxOf(onmars)).backgroundColor;
    const markup = onmars.outerHTML;
    onmars.remove();

    ensureMaterial3Tokens();
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    const el = await mount(landmark(), { label: 'Ana García', initials: 'AG' });
    const box = boxOf(el);

    expect(el.outerHTML).toBe(markup);
    // material3 paints its own primary surface and disables the MarsUI
    // hairline (the border is fully transparent); the box keeps 40px.
    expect(getComputedStyle(box).backgroundColor).not.toBe(onmarsSurface);
    expect(alphaOf(onmarsBorder)).toBeGreaterThan(0);
    expect(alphaOf(getComputedStyle(box).borderColor)).toBe(0);
    expect(box.getBoundingClientRect().width).toBe(40);

    await expectAccessible(document.body);
  });
});

it('renders the documented portrait failure and keeps its identity without an HTTP request', async () => {
  ensureTokens();
  const docs =
    Object.values(
      import.meta.glob<string>('../../../site/docs/src/content/docs/components/avatar.mdx', {
        eager: true,
        import: 'default',
        query: '?raw',
      }),
    )[0] ?? '';
  const example = liveDemoMarkup(docs).find((markup) => markup.includes('src='));
  const main = landmark();
  main.innerHTML = example ?? '';
  try {
    const avatar = main.querySelector('ki-avatar');
    expect(avatar?.getAttribute('src')).toMatch(/^data:image\/png;base64,/u);
    expect(avatar?.getAttribute('label')).toBeTruthy();
    await expect
      .element(page.getByRole('img', { name: avatar?.getAttribute('label') ?? '' }))
      .toBeVisible();
    await expect
      .poll(() => avatar?.shadowRoot?.querySelector('[part="initials"]')?.textContent)
      .toBe('MG');
  } finally {
    main.replaceChildren();
  }
});
