import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
import { requireForcedColorsQuery } from '../../../browser-tests/suite-applicability';
// @spec:123-ki-carousel
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineCard } from '../../../dist/components/ki-card.js';
import { defineCustomElement as defineItem } from '../../../dist/components/ki-carousel-item.js';
import { defineCustomElement } from '../../../dist/components/ki-carousel.js';
import { defineCustomElement as defineIconButton } from '../../../dist/components/ki-icon-button.js';
import { mediaPreferencePollOptions } from '../../../browser-tests/media-preference';

type Carousel = HTMLElement & {
  current: number;
  navigation: boolean;
  pagination: boolean;
  goTo(index: number): Promise<void>;
  next(): Promise<void>;
  previous(): Promise<void>;
};

const browser = commands as unknown as {
  ariaSnapshot(selector: string): Promise<string>;
  emulateColorScheme(value: 'dark' | 'light' | null): Promise<void>;
  emulateForcedColors(value: 'active' | null): Promise<void>;
  emulateReducedMotion(value: 'reduce' | 'no-preference' | null): Promise<void>;
  installClock(): Promise<void>;
  pauseClock(): Promise<void>;
  resumeClock(): Promise<void>;
  fastForwardClock(ms: number): Promise<void>;
};

// The rotation tests fast-forward the shared Playwright clock by up to about
// sixteen seconds, and a test's own timeout can run on that clock once
// another spec has installed it.
vi.setConfig({ testTimeout: 120_000 });

const development =
  (import.meta as ImportMeta & { env: { VITE_KIMEN_DEV_BUILD?: string } }).env
    .VITE_KIMEN_DEV_BUILD === '1';
const styles = document.createElement('style');
const fixture = document.createElement('main');
const names = ['Discover', 'Explore', 'Keep learning together', 'Customize', 'Finish'];
let pausedClock = false;

beforeAll(() => {
  defineCustomElement();
  defineItem();
  defineCard();
  defineIconButton();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  if (pausedClock) {
    pausedClock = false;
    await browser.resumeClock();
  }
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function part(host: Element, name: string): HTMLElement {
  const element = host.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!element) throw new Error(`Missing Carousel part ${name}`);
  return element;
}

function slide(host: Carousel, index: number): HTMLElement {
  const element = host.children.item(index - 1);
  if (!(element instanceof HTMLElement)) throw new Error(`Missing slide ${String(index)}`);
  return element;
}

function geometry(element: HTMLElement): number[] {
  const { x, y, width, height } = element.getBoundingClientRect();
  return [x, y, width, height];
}

async function frames(): Promise<void> {
  if (pausedClock) {
    await browser.fastForwardClock(60);
    return;
  }
  await new Promise<void>((resolve) =>
    requestAnimationFrame(() =>
      requestAnimationFrame(() => {
        resolve();
      }),
    ),
  );
}

async function mount(
  attributes: Record<string, string> = {},
  count = 3,
  container?: HTMLElement,
): Promise<Carousel> {
  const host = document.createElement('ki-carousel') as Carousel;
  host.id = 'carousel-under-test';
  host.setAttribute('label', 'Highlights');
  if (!container) host.style.inlineSize = 'min(100%, 24rem)';
  for (const [name, value] of Object.entries(attributes)) host.setAttribute(name, value);
  for (const [index, name] of names.slice(0, count).entries()) {
    const item = document.createElement('ki-carousel-item');
    const link = document.createElement('a');
    link.href = `#slide-${String(index + 1)}`;
    link.textContent = name;
    link.tabIndex = 0;
    item.append(link);
    host.append(item);
  }
  (container ?? fixture).append(host);
  await frames();
  await expect
    .poll(async () => {
      await frames();
      return (
        host.shadowRoot?.querySelector('ki-indicator') as (HTMLElement & { count: number }) | null
      )?.count;
    })
    .toBe(count);
  return host;
}

async function startClock(): Promise<void> {
  try {
    await browser.installClock();
  } catch {
    // Another spec may already have installed the shared Playwright clock.
  }
  await browser.pauseClock();
  pausedClock = true;
}

function aligned(host: Carousel, index: number, axis: 'left' | 'right' | 'top' = 'left'): boolean {
  return (
    Math.abs(
      slide(host, index).getBoundingClientRect()[axis] -
        part(host, 'viewport').getBoundingClientRect()[axis],
    ) < 0.5
  );
}

it('S1 advances two positions, exposes two slides and reports the new index', async () => {
  const host = await mount({ 'slides-per-view': '2', 'slides-per-move': '2' }, 5);
  const change = vi.fn();
  fixture.addEventListener('ki-slide-change', change, { once: true });

  await page.getByRole('button', { name: 'Next slide' }).click();

  await expect.poll(() => aligned(host, 3)).toBe(true);
  expect(host.current).toBe(3);
  expect(change).toHaveBeenCalledWith(
    expect.objectContaining({ detail: { index: 3 }, composed: true }),
  );
  expect(slide(host, 4).inert).toBe(false);
  expect(slide(host, 5).inert).toBe(true);
});

it('S2 wraps in both directions across the endpoints', async () => {
  const host = await mount({ loop: '', current: '3' });

  await page.getByRole('button', { name: 'Next slide' }).click();

  expect(host.current).toBe(1);
  await host.previous();
  expect(host.current).toBe(3);
});

it('S3 tracks native viewport scrolling and keeps the exposed slide through resize', async () => {
  const host = await mount();
  const viewport = part(host, 'viewport');
  const offset =
    slide(host, 2).getBoundingClientRect().left - viewport.getBoundingClientRect().left;

  viewport.scrollBy({ left: offset * 0.9, behavior: 'instant' });

  await expect.poll(() => aligned(host, 2)).toBe(true);
  await expect.element(page.getByRole('img', { name: 'Slide position, 2 / 3' })).toBeVisible();
  expect(host.current).toBe(2);

  const afterScroll = await browser.ariaSnapshot('#carousel-under-test');
  expect(afterScroll).toContain('group "2 of 3"');
  expect(afterScroll).not.toContain('group "1 of 3"');

  host.style.inlineSize = '12rem';
  await expect.poll(() => aligned(host, 2)).toBe(true);

  const afterResize = await browser.ariaSnapshot('#carousel-under-test');
  expect(afterResize).toContain('group "2 of 3"');
  expect(afterResize).not.toContain('group "1 of 3"');
  expect(afterResize).not.toContain('group "3 of 3"');
  expect(slide(host, 1).inert).toBe(true);
  expect(slide(host, 2).inert).toBe(false);
  expect(slide(host, 3).inert).toBe(true);
});

it('S4 selects a slide via the API and emits once per effective change', async () => {
  const host = await mount();
  const change = vi.fn();
  host.addEventListener('ki-slide-change', change);

  await host.goTo(3);
  await host.next();

  expect(host.current).toBe(3);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change.mock.calls[0]?.[0]).toHaveProperty('detail', { index: 3 });
  host.current = 2;
  await expect.poll(() => aligned(host, 2)).toBe(true);
});

it('S4 keeps the requested slide through a resize that lands while it glides into place', async () => {
  await browser.emulateReducedMotion('no-preference');
  try {
    const host = await mount();
    const change = vi.fn();
    host.addEventListener('ki-slide-change', change);

    // The smooth alignment toward slide 2 starts on the next frame, and the
    // same frame delivers the resize observation, while the viewport offset
    // still shows slide 1. A freshly connected carousel is in this state for
    // its first frame: its initial observation lands on whatever moved first.
    await host.next();
    host.style.inlineSize = '20rem';

    await expect.poll(() => aligned(host, 2)).toBe(true);
    expect(host.current).toBe(2);
    expect(
      change.mock.calls.map(([event]) => (event as CustomEvent<{ index: number }>).detail),
    ).toEqual([{ index: 2 }]);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S5 activates with Space and leaves focus on the navigation control', async () => {
  const host = await mount();
  const next = part(host, 'next');
  next.focus();

  await userEvent.keyboard(' ');

  await expect.poll(() => host.current).toBe(2);
  expect(host.shadowRoot?.activeElement).toBe(next);
});

it('S6 exposes a named carousel and only the visible slide, without axe violations', async () => {
  const host = await mount();

  const tree = await browser.ariaSnapshot('#carousel-under-test');

  expect(tree).toContain('region "Highlights"');
  expect(tree).toContain('group "1 of 3"');
  expect(tree).not.toContain('group "2 of 3"');
  expect(tree).not.toContain('group "3 of 3"');
  expect(host.getAttribute('aria-roledescription')).toBe('carousel');
  expect(slide(host, 2).inert).toBe(true);
  await expectAccessible(fixture);
});

it('S7 writes the new position into a polite live region', async () => {
  const host = await mount();

  await host.next();

  await expect.poll(() => part(host, 'announcement').textContent).toBe('2 of 3');
  expect(part(host, 'announcement').getAttribute('aria-live')).toBe('polite');
});

it('S8 stops on focus, keeps the manual announcement and restarts with Play', async () => {
  await browser.emulateReducedMotion('no-preference');
  try {
    await startClock();
    const host = await mount({ autoplay: '5000', loop: '' });
    const rotation = part(host, 'rotation');
    const viewport = part(host, 'viewport');
    const scrollSettled =
      'onscrollend' in viewport
        ? new Promise<void>((resolve) => {
            viewport.addEventListener(
              'scrollend',
              () => {
                resolve();
              },
              { once: true },
            );
          })
        : undefined;
    expect(part(host, 'announcement').getAttribute('aria-live')).toBe('off');
    await browser.fastForwardClock(5100);
    expect(host.current).toBe(2);

    rotation.focus();
    // Native smooth scrolling can still be in flight after current changes.
    // Finish it while rotation is stopped so its scroll events cannot rearm Play's timer.
    if (scrollSettled) await scrollSettled;
    else await expect.poll(() => aligned(host, 2)).toBe(true);
    await frames();
    await browser.fastForwardClock(5200);

    expect(host.current).toBe(2);
    expect(part(host, 'announcement').getAttribute('aria-live')).toBe('polite');
    expect(rotation.textContent).toBe('Play');
    await userEvent.keyboard(' ');
    await frames();
    expect(rotation.textContent).toBe('Pause');
    expect(part(host, 'announcement').getAttribute('aria-live')).toBe('off');
    await browser.fastForwardClock(5000);
    expect(host.current).toBe(3);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S9 keeps the position after Pause is clicked', async () => {
  await browser.emulateReducedMotion('no-preference');
  try {
    await startClock();
    const host = await mount({ autoplay: '5000', loop: '' });

    await page.getByRole('button', { name: 'Pause' }).click();
    await frames();
    await browser.fastForwardClock(5200);

    expect(host.current).toBe(1);
    expect(part(host, 'rotation').textContent).toBe('Play');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S10 pauses over content and resumes after the pointer leaves', async () => {
  await browser.emulateReducedMotion('no-preference');
  try {
    await startClock();
    const host = await mount({ autoplay: '5000', loop: '' });

    await page.getByRole('link', { name: 'Discover' }).hover();
    await browser.fastForwardClock(5200);
    expect(host.current).toBe(1);

    await parkPointer();
    await browser.fastForwardClock(5100);
    expect(host.current).toBe(2);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it.each(['multi-browse', 'hero', 'uncontained', 'full-screen'])(
  'S11 keeps the slide, navigation and position available in %s',
  async (layout) => {
    const host = await mount({ layout }, 5);

    await host.next();

    await expect.poll(() => aligned(host, 2, layout === 'full-screen' ? 'top' : 'left')).toBe(true);
    await expect.element(page.getByRole('link', { name: 'Explore' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Previous slide' })).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Next slide' })).toBeVisible();
    await expect.element(page.getByRole('img', { name: 'Slide position, 2 / 5' })).toBeVisible();
  },
);

it('S12 hides small preview text until that item grows into the active slide', async () => {
  const host = await mount({ layout: 'multi-browse' }, 5);
  const preview = slide(host, 3);
  const initialWidth = preview.getBoundingClientRect().width;
  const text = page.getByText('Keep learning together');
  await expect.element(text).not.toBeVisible();
  expect(preview.inert).toBe(true);
  expect(initialWidth).toBeGreaterThan(0);

  await host.goTo(3);

  await expect.element(text).toBeVisible();
  expect(preview.inert).toBe(false);
  expect(preview.getBoundingClientRect().width).toBeGreaterThan(initialWidth);
});

it.each(['single', 'multi-browse', 'hero', 'uncontained'])(
  'S26 fills a flex row and keeps its size and controls steady in %s',
  async (layout) => {
    // Without motion every step settles at once, including the indicator's dots.
    await browser.emulateReducedMotion('reduce');
    try {
      const row = document.createElement('div');
      row.style.cssText = 'display:flex;inline-size:min(100%, 36rem)';
      fixture.append(row);
      const host = await mount({ layout }, 3, row);
      const tallestSlide = slide(host, 2);
      tallestSlide.firstElementChild?.setAttribute('style', 'min-block-size:15rem');
      const viewport = part(host, 'viewport');
      const previous = part(host, 'previous');
      const next = part(host, 'next');
      const steady = (): void => {
        expect(host.getBoundingClientRect().width).toBeCloseTo(row.getBoundingClientRect().width);
        expect(viewport.getBoundingClientRect().height).toBeCloseTo(
          tallestSlide.getBoundingClientRect().height,
        );
        expect(viewport.getBoundingClientRect().height).toBeGreaterThan(
          tallestSlide.firstElementChild?.getBoundingClientRect().height ?? 0,
        );
      };
      steady();
      const before = [host, viewport, previous, next].map(geometry);

      for (const index of [2, 3]) {
        await page.getByRole('button', { name: 'Next slide' }).click();
        await expect.poll(() => host.current).toBe(index);
        // The final multi-browse slide rests against the end edge.
        const edge = layout === 'multi-browse' && index === 3 ? 'right' : 'left';
        await expect.poll(() => aligned(host, index, edge)).toBe(true);
        await frames();

        steady();
        expect([host, viewport, previous, next].map(geometry)).toEqual(before);
      }
    } finally {
      await browser.emulateReducedMotion(null);
    }
  },
);

it.each(['ltr', 'rtl'])(
  'S27 mirrors the final multi-browse previews and keeps the active width in %s',
  async (dir) => {
    const host = await mount({ layout: 'multi-browse', dir });
    const viewport = part(host, 'viewport');
    const end = dir === 'rtl' ? 'left' : 'right';
    const start = dir === 'rtl' ? 'right' : 'left';
    const first = slide(host, 1);
    const second = slide(host, 2);
    const third = slide(host, 3);
    const large = first.getBoundingClientRect().width;
    const medium = second.getBoundingClientRect().width;
    const small = third.getBoundingClientRect().width;

    await host.goTo(3);
    await expect.poll(() => host.current).toBe(3);
    expect(first.getBoundingClientRect().width).toBeCloseTo(small, 1);
    expect(second.getBoundingClientRect().width).toBeCloseTo(medium, 1);
    expect(third.getBoundingClientRect().width).toBeCloseTo(large, 1);
    expect(first.getBoundingClientRect()[start]).toBeCloseTo(
      viewport.getBoundingClientRect()[start],
      0,
    );
    expect(third.getBoundingClientRect()[end]).toBeCloseTo(
      viewport.getBoundingClientRect()[end],
      0,
    );
    // Small, then medium, then the large slide: left to right in LTR, right to left in RTL.
    const lefts = [first, second, third].map((item) => item.getBoundingClientRect().left);
    expect(lefts).toEqual([...lefts].sort((a, b) => (dir === 'rtl' ? b - a : a - b)));
    expect(second.inert).toBe(true);

    const previousEnd = slide(host, 2).getBoundingClientRect()[end];
    viewport.scrollTo({
      left: viewport.scrollLeft + previousEnd - viewport.getBoundingClientRect()[end],
      behavior: 'instant',
    });
    await expect.poll(() => host.current).toBe(2);
  },
);

it('S28 honors the themed intrinsic width and fits the tallest multi-browse slide', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const row = document.createElement('div');
    row.style.cssText = 'display:inline-flex;max-inline-size:100%';
    row.style.setProperty('--ki-carousel-intrinsic-inline-size', '320px');
    fixture.append(row);
    const host = await mount({ layout: 'multi-browse' }, 3, row);
    const tallText = document.createElement('p');
    tallText.style.minBlockSize = '280px';
    tallText.textContent = 'Additional detail';
    const lastLine = document.createElement('span');
    lastLine.textContent = 'End of the slide';
    const tallSlide = slide(host, 2);
    tallSlide.append(tallText, lastLine);
    const before = geometry(host);
    const viewport = part(host, 'viewport');
    expect(viewport.getBoundingClientRect().width).toBe(320);

    await page.getByRole('button', { name: 'Next slide' }).click();
    await expect.poll(() => aligned(host, 2)).toBe(true);

    expect(geometry(host)).toEqual(before);
    expect(viewport.getBoundingClientRect().height).toBeGreaterThan(tallText.offsetHeight);
    expect(lastLine.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      viewport.getBoundingClientRect().bottom,
    );
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S13 follows a navigation background token override', async () => {
  const host = await mount();

  host.style.setProperty('--ki-carousel-control-bg', 'yellow');

  expect(getComputedStyle(part(host, 'next')).backgroundColor).toBe('rgb(255, 255, 0)');
});

/** What a resting arrow paints, read the same way from the carousel and the reference control. */
interface RestingControl {
  inlineSize: number;
  blockSize: number;
  radius: string;
  backgroundColor: string;
  backgroundImage: string;
  border: string;
  color: string;
  boxShadow: string;
  glyph: string;
}

function restingControl(control: HTMLElement, glyph: Element): RestingControl {
  const style = getComputedStyle(control);
  const { width, height } = control.getBoundingClientRect();
  const icon = glyph.getBoundingClientRect();
  return {
    inlineSize: width,
    blockSize: height,
    radius: style.borderRadius,
    backgroundColor: style.backgroundColor,
    backgroundImage: style.backgroundImage,
    border: ['top', 'right', 'bottom', 'left']
      .map((side) =>
        ['width', 'style', 'color']
          .map((facet) => style.getPropertyValue(`border-${side}-${facet}`))
          .join(' '),
      )
      .join(' | '),
    color: style.color,
    boxShadow: style.boxShadow,
    glyph: `${String(icon.width)}x${String(icon.height)}`,
  };
}

interface ReferenceOutline {
  host: HTMLElement;
  control: HTMLElement;
  /** The wrapper the icon button scales while pressed. */
  iconPart: HTMLElement;
  glyph: HTMLElement;
}

/** A real `ki-icon-button size="sm" variant="outline"`, the onmars arrows' reference. */
async function referenceOutline(): Promise<ReferenceOutline> {
  const host = document.createElement('ki-icon-button');
  host.setAttribute('size', 'sm');
  host.setAttribute('variant', 'outline');
  host.setAttribute('label', 'Reference');
  const glyph = document.createElement('ki-icon');
  glyph.setAttribute('name', 'chevron-right');
  host.append(glyph);
  fixture.append(host);
  await expect.poll(() => host.shadowRoot?.querySelector('[part~="icon"]')).toBeTruthy();
  await frames();
  const control = host.shadowRoot?.querySelector<HTMLElement>('button');
  const iconPart = host.shadowRoot?.querySelector<HTMLElement>('[part~="icon"]');
  if (!control || !iconPart) throw new Error('Missing reference icon button parts');
  return { host, control, iconPart, glyph };
}

/** The paint of a control in a state: fill, overlay image, border, ink and shadow. */
function statePaint(control: HTMLElement): Record<string, string> {
  const style = getComputedStyle(control);
  return {
    backgroundColor: style.backgroundColor,
    backgroundImage: style.backgroundImage,
    border: ['top', 'right', 'bottom', 'left']
      .map((side) =>
        ['width', 'style', 'color']
          .map((facet) => style.getPropertyValue(`border-${side}-${facet}`))
          .join(' '),
      )
      .join(' | '),
    color: style.color,
    boxShadow: style.boxShadow,
  };
}

async function settle(milliseconds: number): Promise<void> {
  await new Promise<void>((resolve) => {
    setTimeout(resolve, milliseconds);
  });
  await frames();
}

/**
 * Hold a pointer press on `target` and read `read()` while the press lasts,
 * once any press transition has finished.
 */
async function whilePressed<T>(target: HTMLElement, read: () => T): Promise<T> {
  const down = new Promise<void>((resolve) => {
    target.addEventListener(
      'pointerdown',
      () => {
        resolve();
      },
      { capture: true, once: true },
    );
  });
  const release = userEvent.click(target, { delay: 1000 }).then(() => undefined);
  try {
    await Promise.race([down, release]);
    await settle(400);
    return read();
  } finally {
    await release;
    await parkPointer();
  }
}

it.each(['single', 'multi-browse', 'hero', 'uncontained', 'full-screen'])(
  'S29 gives onmars %s card corners and small flat outline arrows',
  async (layout) => {
    const host = await mount({ layout, current: '2' });
    const card = document.createElement('ki-card');
    card.textContent = 'Reference card';
    fixture.append(card);
    const { control: outlineControl, glyph: outlineGlyph } = await referenceOutline();
    await expect.poll(() => card.shadowRoot?.querySelector('[part~="card"]')).toBeTruthy();
    const cardSurface = card.shadowRoot?.querySelector<HTMLElement>('[part~="card"]');
    if (!cardSurface) throw new Error('Missing reference card part');
    const cardRadius = getComputedStyle(cardSurface).borderRadius;
    const reference = restingControl(outlineControl, outlineGlyph);

    // The onmars rules: the card corner, and the small control's size, corner and glyph.
    expect(cardRadius).toBe('14px');
    expect(reference).toMatchObject({
      inlineSize: 32,
      blockSize: 32,
      radius: '8px',
      backgroundColor: 'rgba(0, 0, 0, 0)',
      glyph: '18x18',
    });
    expect(reference.boxShadow).toMatch(/^(?:none|rgba\(0, 0, 0, 0\) 0px 0px 0px 0px)$/u);
    expect(getComputedStyle(part(host, 'viewport')).borderRadius).toBe(cardRadius);
    for (const item of host.children) expect(getComputedStyle(item).borderRadius).toBe(cardRadius);
    for (const name of ['previous', 'next']) {
      const arrow = part(host, name);
      const glyph = arrow.querySelector('ki-icon');
      if (!glyph) throw new Error('Missing arrow glyph');

      expect(getComputedStyle(arrow).borderInlineStartStyle).toBe('solid');
      expect(getComputedStyle(glyph).fontSize).toBe('18px');
      expect(restingControl(arrow, glyph), `${name} arrow`).toEqual(reference);
    }
  },
);

/**
 * Emulate a motion preference once the carousel and the reference button are
 * rendered. WebKit re-evaluates a component's shadow media queries only in the
 * shadow roots in the document when the preference changes: a control mounted
 * after the switch keeps the motion of the previous preference, so the
 * reference would ease its hover fill, or dip under reduced motion.
 */
async function emulateMotionOn(
  motion: 'reduce' | 'no-preference',
  reference: HTMLElement,
): Promise<void> {
  const reduce = motion === 'reduce';
  await browser.emulateReducedMotion(motion);
  await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(reduce);
  await expect
    .poll(() => getComputedStyle(reference).transitionDuration === '0s', mediaPreferencePollOptions)
    .toBe(reduce);
}

it.for(['light', 'dark'] as const)(
  'S30 hovers an onmars arrow like a small outline icon button in the %s scheme',
  async (scheme, context) => {
    if (!matchMedia('(hover: hover)').matches) markBrowserNotApplicable(context, 'requires-hover');
    await browser.emulateColorScheme(scheme);
    try {
      const host = await mount();
      const arrow = part(host, 'next');
      const reference = await referenceOutline();
      // The icon button eases its fill: read both once they rest.
      await emulateMotionOn('reduce', reference.control);
      const resting = statePaint(reference.control);

      await userEvent.hover(reference.host);
      await frames();
      const expected = statePaint(reference.control);
      await parkPointer();
      await userEvent.hover(arrow);
      await frames();

      expect(expected, 'the reference hover changes its paint').not.toEqual(resting);
      expect(statePaint(arrow)).toEqual(expected);
    } finally {
      await browser.emulateColorScheme(null);
      await browser.emulateReducedMotion(null);
    }
  },
);

it.each([
  ['light', 'no-preference'],
  ['dark', 'no-preference'],
  ['light', 'reduce'],
  ['dark', 'reduce'],
] as const)(
  'S31 presses an onmars arrow like a small outline icon button in the %s scheme with %s motion',
  async (scheme, motion) => {
    await browser.emulateColorScheme(scheme);
    try {
      const host = await mount();
      const arrow = part(host, 'next');
      const glyph = arrow.querySelector<HTMLElement>('ki-icon');
      if (!glyph) throw new Error('Missing arrow glyph');
      const reference = await referenceOutline();
      await emulateMotionOn(motion, reference.control);
      const resting = statePaint(reference.control);

      const expected = await whilePressed(reference.host, () => ({
        active: reference.control.matches(':active'),
        paint: statePaint(reference.control),
        transform: getComputedStyle(reference.control).transform,
        glyphTransform: getComputedStyle(reference.iconPart).transform,
      }));
      const pressed = await whilePressed(arrow, () => ({
        active: arrow.matches(':active'),
        paint: statePaint(arrow),
        transform: getComputedStyle(arrow).transform,
        glyphTransform: getComputedStyle(glyph).transform,
      }));

      // A pressed outline icon button returns to its resting paint.
      expect(expected.paint).toEqual(resting);
      expect(expected).toMatchObject(
        motion === 'reduce'
          ? { active: true, transform: 'none', glyphTransform: 'none' }
          : {
              active: true,
              transform: 'matrix(0.96, 0, 0, 0.96, 0, 0)',
              glyphTransform: 'matrix(0.92, 0, 0, 0.92, 0, 0)',
            },
      );
      expect(pressed).toEqual(expected);
    } finally {
      await browser.emulateColorScheme(null);
      await browser.emulateReducedMotion(null);
    }
  },
);

it('S14 retains forced-color control boundaries and glyphs', async (test) => {
  await browser.emulateForcedColors('active');
  try {
    await requireForcedColorsQuery(test);
    const host = await mount();

    const button = part(host, 'next');
    const computed = getComputedStyle(button);
    expect(computed.borderInlineStartStyle).toBe('solid');
    expect(computed.borderInlineStartColor).toBe(computed.color);
    await expect
      .poll(() => {
        const glyph = button.querySelector('ki-icon')?.shadowRoot?.querySelector('svg');
        return glyph?.getBoundingClientRect().width ?? 0;
      })
      .toBeGreaterThan(0);
  } finally {
    await browser.emulateForcedColors(null);
  }
});

it('S15 selects and sizes immediately with reduced motion and leaves rotation paused', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const host = await mount({ autoplay: '100', layout: 'multi-browse' });
    const preview = slide(host, 2);
    const small = preview.getBoundingClientRect().width;

    await host.next();

    expect(aligned(host, 2)).toBe(true);
    expect(preview.getBoundingClientRect().width).toBeGreaterThan(small);
    expect(getComputedStyle(preview).transitionDuration).toBe('0s');
    expect(part(host, 'announcement').getAttribute('aria-live')).toBe('polite');
    expect(part(host, 'rotation').getAttribute('aria-disabled')).toBe('true');
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S16 has a leftward next position in right-to-left reading order', async () => {
  const host = await mount({ dir: 'rtl' });
  expect(slide(host, 2).getBoundingClientRect().right).toBeLessThan(
    slide(host, 1).getBoundingClientRect().right,
  );

  await page.getByRole('button', { name: 'Next slide' }).click();

  await expect.poll(() => aligned(host, 2, 'right')).toBe(true);
  expect(host.current).toBe(2);
});

it('S18 can independently hide each control group and keeps a keyboard path', async () => {
  const host = await mount();

  host.navigation = false;

  await expect.element(page.getByRole('button', { name: 'Next slide' })).not.toBeInTheDocument();
  const viewport = part(host, 'viewport');
  expect(viewport.tabIndex).toBe(0);
  viewport.focus();
  await userEvent.keyboard('{ArrowRight}');
  expect(host.current).toBe(2);
  await expect.element(page.getByRole('img', { name: 'Slide position, 2 / 3' })).toBeVisible();

  host.pagination = false;
  await expect.element(page.getByRole('img', { name: /Slide position/ })).not.toBeInTheDocument();
});

it('S19 skips offscreen links in the tab sequence', async () => {
  const host = await mount();
  slide(host, 1).querySelector('a')?.focus();

  await userEvent.tab();

  expect(host.shadowRoot?.activeElement).toBe(part(host, 'previous'));
});

it('S11 lets the reader continue through an oversized full-screen slide', async () => {
  const host = await mount({ layout: 'full-screen' });
  const viewport = part(host, 'viewport');
  slide(host, 1).style.minBlockSize = `${String(viewport.clientHeight * 4)}px`;
  const offset = viewport.clientHeight * 2.5;

  viewport.scrollBy({ top: offset, behavior: 'instant' });

  await expect.poll(() => Math.abs(viewport.scrollTop - offset) < 0.5).toBe(true);
  await frames();
  expect(host.current).toBe(1);
  expect(slide(host, 1).inert).toBe(false);
});

/**
 * A looping three-slide carousel on a paused clock, with rotation armed only
 * after it has mounted, so the time spent mounting never counts toward the
 * interval. Returns the indexes its slide changes report.
 */
async function rotatingCarousel(interval: number): Promise<{ host: Carousel; changes: number[] }> {
  await startClock();
  const host = await mount({ loop: '' });
  const changes: number[] = [];
  host.addEventListener('ki-slide-change', (event) => {
    changes.push((event as CustomEvent<{ index: number }>).detail.index);
  });
  host.setAttribute('autoplay', String(interval));
  return { host, changes };
}

function floorWarnings(warn: { mock: { calls: unknown[][] } }): unknown[][] {
  return warn.mock.calls.filter(
    ([message]) => typeof message === 'string' && message.includes('5000 ms floor'),
  );
}

it.each([1, 334, 4999])(
  'S21 waits the full five seconds when autoplay is %i milliseconds',
  async (interval) => {
    await browser.emulateReducedMotion('no-preference');
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
    try {
      const { host, changes } = await rotatingCarousel(interval);

      await browser.fastForwardClock(4999);

      expect(changes).toEqual([]);
      expect(host.current).toBe(1);
      expect(floorWarnings(warn)).toHaveLength(development ? 1 : 0);
    } finally {
      warn.mockRestore();
      await browser.emulateReducedMotion(null);
    }
  },
);

it('S22 moves once in six seconds when autoplay is 1 millisecond', async () => {
  await browser.emulateReducedMotion('no-preference');
  try {
    const { host, changes } = await rotatingCarousel(1);

    await browser.fastForwardClock(6000);

    expect(changes).toEqual([2]);
    expect(host.current).toBe(2);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S23 keeps an 8000 millisecond interval as set', async () => {
  await browser.emulateReducedMotion('no-preference');
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    const { host, changes } = await rotatingCarousel(8000);

    await browser.fastForwardClock(12_000);

    expect(changes).toEqual([2]);
    expect(host.current).toBe(2);
    expect(floorWarnings(warn)).toEqual([]);
  } finally {
    warn.mockRestore();
    await browser.emulateReducedMotion(null);
  }
});

it.each(['light', 'dark'])(
  'paints the unavailable %s arrow and keeps its keyboard stop',
  async (scheme) => {
    const host = await mount({ 'data-ki-color-scheme': scheme });
    const previous = part(host, 'previous');
    const next = part(host, 'next');
    const sample = document.createElement('span');
    sample.style.backgroundColor = 'var(--ki-surface-disabled-low-em)';
    sample.style.color = 'var(--ki-text-base-em)';
    sample.dataset.kiColorScheme = scheme;
    fixture.append(sample);
    const expected = getComputedStyle(sample);
    const actual = getComputedStyle(previous);
    expect(actual.backgroundColor).toBe(expected.backgroundColor);
    expect(actual.color).toBe(expected.color);
    expect(actual.color).not.toBe(getComputedStyle(next).color);
    expect(previous.getAttribute('aria-disabled')).toBe('true');

    slide(host, 1).querySelector('a')?.focus();
    await userEvent.tab();
    expect(host.shadowRoot?.activeElement).toBe(previous);
    await userEvent.keyboard('{Enter}');
    expect(host.current).toBe(1);
  },
);
