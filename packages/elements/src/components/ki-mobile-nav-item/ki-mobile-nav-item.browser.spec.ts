// @spec:119-ki-mobile-nav
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineMobileNavItem } from '../../../dist/components/ki-mobile-nav-item.js';
import { defineCustomElement as defineMobileNav } from '../../../dist/components/ki-mobile-nav.js';
import { defineCustomElement as defineSidebarItem } from '../../../dist/components/ki-sidebar-item.js';
import { defineCustomElement as defineSidebar } from '../../../dist/components/ki-sidebar.js';
import '../../../icons/house.js';
import '../../../icons/inbox.js';
import '../../../icons/search.js';
import { mediaPreferencePollOptions } from '../../../browser-tests/media-preference';

const preferences = commands as unknown as {
  emulateForcedColors(mode: 'active' | null): Promise<void>;
  emulateReducedMotion(mode: 'no-preference' | 'reduce' | null): Promise<void>;
};

const tokens = document.createElement('style');
let fixture: HTMLElement | undefined;

beforeAll(() => {
  defineMobileNav();
  defineMobileNavItem();
  defineSidebar();
  defineSidebarItem();
  tokens.textContent = tokensCss + material3Css;
  document.head.append(tokens);
});

afterEach(async () => {
  fixture?.remove();
  fixture = undefined;
  await parkPointer();
});

afterAll(() => {
  tokens.remove();
});

function mount(): HTMLElement {
  fixture = document.createElement('main');
  fixture.setAttribute('aria-label', 'App');
  fixture.innerHTML = `
    <ki-mobile-nav label="Main">
      <ki-mobile-nav-item href="/" icon-name="house" current>Home</ki-mobile-nav-item>
      <ki-mobile-nav-item href="/search" icon-name="search">Search</ki-mobile-nav-item>
      <ki-mobile-nav-item href="/inbox" icon-name="inbox" count="3">Inbox</ki-mobile-nav-item>
    </ki-mobile-nav>
  `;
  document.body.append(fixture);
  return fixture;
}

it('S5 exposes the named landmark, current page and full localizable unread count', async () => {
  const root = mount();
  const nav = page.getByRole('navigation', { name: 'Main', exact: true });
  const home = page.getByRole('link', { name: 'Home', exact: true });
  const inbox = page.getByRole('link', { name: /^Inbox\s*,\s*3 new$/u });
  await expect.element(nav).toBeVisible();
  await expect.element(home).toHaveAttribute('aria-current', 'page');
  await expect.element(inbox).toBeVisible();
  await expect.element(inbox).not.toHaveAttribute('aria-label');
  await expect.element(inbox).not.toHaveAttribute('aria-current');
  await expectAccessible(root);

  const item = root.querySelector('ki-mobile-nav-item[count]');
  const indicator = () =>
    item?.shadowRoot?.querySelector('ki-counter')?.shadowRoot?.querySelector('[part="indicator"]')
      ?.textContent;
  await expect.poll(indicator).toBe('3');
  item?.setAttribute('count', '125');
  item?.setAttribute('count-label', '{count} unread');
  const localized = page.getByRole('link', { name: /^Inbox\s*,\s*125 unread$/u });
  await expect.element(localized).toBeVisible();
  await expect.element(localized).not.toHaveAttribute('aria-label');

  await expect.poll(indicator).toBe('99+');

  if (item) item.textContent = 'Messages';
  await expect
    .element(page.getByRole('link', { name: /^Messages\s*,\s*125 unread$/u }))
    .toBeVisible();

  item?.setAttribute('count', '0');
  await expect.element(page.getByRole('link', { name: 'Messages', exact: true })).toBeVisible();
  await expect.poll(indicator).toBeUndefined();
});

it('S6 distinguishes the current destination with a theme override and under display preferences', async () => {
  const root = mount();
  const themedFill = 'rgb(220, 235, 250)';
  const themedIcon = 'rgb(250, 235, 220)';
  const bar = page.getByRole('navigation', { name: 'Main' });
  const home = page.getByRole('link', { name: 'Home' });
  const search = page.getByRole('link', { name: 'Search' });
  await expect.element(home).toBeVisible();
  await expect.element(search).toBeVisible();
  const current = home.element().querySelector('[part="indicator"]');
  const ordinary = search.element().querySelector('[part="indicator"]');
  if (!current || !ordinary) throw new Error('Missing icon indicators');

  // Reduced motion first: an override set while the colour transition is
  // enabled would be read halfway through its fade.
  await preferences.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    root.style.setProperty('--ki-mobile-nav-item-current-bg', themedFill);
    root.style.setProperty('--ki-mobile-nav-indicator-bg', themedIcon);
    expect(getComputedStyle(home.element()).backgroundColor).toBe(themedFill);
    expect(getComputedStyle(search.element()).backgroundColor).not.toBe(themedFill);
    expect(getComputedStyle(current).backgroundColor).toBe(themedIcon);
    expect(getComputedStyle(ordinary).backgroundColor).not.toBe(themedIcon);

    expect(getComputedStyle(current).getPropertyValue('animation-name')).toBe('none');
    expect(getComputedStyle(bar.element()).getPropertyValue('animation-name')).toBe('none');
    expect(getComputedStyle(home.element()).transitionDuration).toBe('0s');
    expect(getComputedStyle(search.element()).transitionDuration).toBe('0s');

    await preferences.emulateForcedColors('active');
    const forcedColors = matchMedia('(forced-colors: active)');
    if (navigator.userAgent.includes('Chrome/')) {
      await expect.poll(() => forcedColors.matches).toBe(true);
    }
    if (forcedColors.matches) {
      // WebKit can apply the media rule without exposing forced-color-adjust in CSSOM.
      await expect
        .poll(() => {
          const fill = getComputedStyle(current).backgroundColor;
          return {
            repainted: fill !== themedIcon,
            distinguished:
              fill !== getComputedStyle(ordinary).backgroundColor &&
              fill !== getComputedStyle(bar.element()).backgroundColor,
          };
        }, mediaPreferencePollOptions)
        .toEqual({ repainted: true, distinguished: true });
    }
  } finally {
    await preferences.emulateForcedColors(null);
    await preferences.emulateReducedMotion(null);
  }
});

function mountSidebar(root: HTMLElement): void {
  root.insertAdjacentHTML(
    'afterbegin',
    `<ki-sidebar label="Sidebar">
      <ki-sidebar-item href="/" current>Sidebar home</ki-sidebar-item>
      <ki-sidebar-item href="/search">Sidebar search</ki-sidebar-item>
    </ki-sidebar>`,
  );
}

/** A light-DOM element styled from tokens, to read what a token resolves to. */
function probe(root: HTMLElement, style: Partial<CSSStyleDeclaration>): CSSStyleDeclaration {
  const element = document.createElement('div');
  Object.assign(element.style, style);
  root.append(element);
  return getComputedStyle(element);
}

const colorsOf = (element: Element) => {
  const { backgroundColor, color } = getComputedStyle(element);
  return { backgroundColor, color };
};

const transparent = 'rgba(0, 0, 0, 0)';

/**
 * The anatomy the onmars restyle keeps: the icon above a caption-1 medium
 * label, the unread counter on Inbox, and a 48 by 48 CSS pixel target.
 */
function expectDestinationAnatomy(root: HTMLElement): void {
  const caption = probe(root, {
    fontSize: 'var(--ki-typography-size-caption-1)',
    fontWeight: 'var(--ki-typography-weight-body-medium)',
    lineHeight: 'var(--ki-typography-line-height-caption-1)',
  });
  const items = [...root.querySelectorAll('ki-mobile-nav-item')];
  expect(items).toHaveLength(3);
  for (const item of items) {
    const link = item.shadowRoot?.querySelector('a');
    if (!link) throw new Error('Missing destination link');
    const icon = link.querySelector('[part="indicator"]');
    const label = link.querySelector('[part="label"]');
    if (!icon || !label) throw new Error('Missing icon or label');
    const target = link.getBoundingClientRect();
    expect(target.width).toBeGreaterThanOrEqual(48);
    expect(target.height).toBeGreaterThanOrEqual(48);
    expect(icon.getBoundingClientRect().bottom).toBeLessThanOrEqual(
      label.getBoundingClientRect().top + 0.5,
    );
    const text = getComputedStyle(label);
    expect({
      fontSize: text.fontSize,
      fontWeight: text.fontWeight,
      lineHeight: text.lineHeight,
    }).toEqual({
      fontSize: caption.fontSize,
      fontWeight: caption.fontWeight,
      lineHeight: caption.lineHeight,
    });
  }
  const inbox = page.getByRole('link', { name: /^Inbox\s*,\s*3 new$/u }).element();
  const counter = inbox.querySelector('ki-counter');
  if (!counter) throw new Error('Missing unread counter');
  const badge = counter.getBoundingClientRect();
  const destination = inbox.getBoundingClientRect();
  expect(badge.width).toBeGreaterThan(0);
  expect(badge.height).toBeGreaterThan(0);
  expect(badge.left).toBeGreaterThanOrEqual(destination.left - 0.5);
  expect(badge.right).toBeLessThanOrEqual(destination.right + 0.5);
}

it.each(['light', 'dark'])(
  'S8 onmars %s matches the current sidebar row in both variants',
  async (scheme) => {
    const root = mount();
    const nav = root.querySelector('ki-mobile-nav');
    const item = nav?.querySelector('ki-mobile-nav-item[current]');
    if (!nav || !item) throw new Error('Missing current mobile destination');
    mountSidebar(root);
    const bar = page.getByRole('navigation', { name: 'Main' });
    const home = page.getByRole('link', { name: 'Home', exact: true });
    const sidebarHome = page.getByRole('link', { name: 'Sidebar home', exact: true });
    const treatment = probe(root, {
      borderRadius: 'var(--ki-card-radius)',
      boxShadow: 'var(--ki-elevation-e3)',
      marginBlock: 'var(--ki-space-xs)',
      marginInline: 'var(--ki-space-xxs)',
    });

    // Reduce motion once the destinations render, before the scheme changes
    // their colours. WebKit re-evaluates a component's shadow media queries
    // only in the shadow roots styled when the preference changes: a
    // destination still rendering at the switch would ease from its light
    // colours.
    await expect.element(home).toBeVisible();
    await expect.element(sidebarHome).toBeVisible();
    await preferences.emulateReducedMotion('reduce');
    try {
      await expect
        .poll(() => getComputedStyle(home.element()).transitionDuration, mediaPreferencePollOptions)
        .toBe('0s');
      root.setAttribute('data-ki-color-scheme', scheme);
      expect(getComputedStyle(root).colorScheme).toBe(scheme);
      const sidebarStyle = getComputedStyle(sidebarHome.element());
      const paintedLink = getComputedStyle(home.element());
      expect(sidebarStyle.backgroundColor).not.toBe(transparent);
      expect(colorsOf(home.element())).toEqual(colorsOf(sidebarHome.element()));
      expect(paintedLink.borderRadius).toBe('12px');
      expect(Number.parseFloat(paintedLink.borderRadius)).toBeGreaterThan(0);
      expect(paintedLink.marginBlock).toBe(treatment.marginBlock);
      // Firefox retains percentages in the computed clamp(). Measure its used inset.
      const itemBox = item.getBoundingClientRect();
      const linkBox = home.element().getBoundingClientRect();
      const inset = Number.parseFloat(treatment.marginInline);
      expect(linkBox.left - itemBox.left).toBeCloseTo(inset);
      expect(itemBox.right - linkBox.right).toBeCloseTo(inset);

      const indicator = home.element().querySelector('[part="indicator"]');
      if (!indicator) throw new Error('Missing current icon');
      expect(getComputedStyle(indicator).backgroundColor).toBe(transparent);
      expect(getComputedStyle(indicator).outlineWidth).toBe('0px');
      expect(getComputedStyle(indicator).color).toBe(paintedLink.color);
      expectDestinationAnatomy(root);

      nav.setAttribute('variant', 'floating');
      await expect.poll(() => getComputedStyle(bar.element()).boxShadow).toBe(treatment.boxShadow);
      expect(getComputedStyle(bar.element()).borderRadius).toBe(treatment.borderRadius);
      expect(colorsOf(home.element())).toEqual(colorsOf(sidebarHome.element()));
      expectDestinationAnatomy(root);
    } finally {
      await preferences.emulateReducedMotion(null);
    }
  },
);

it('S9 gives an onmars destination sidebar hover and press colours with optional motion', async () => {
  const root = mount();
  mountSidebar(root);
  const search = page.getByRole('link', { name: 'Search', exact: true });
  const sidebarSearch = page.getByRole('link', { name: 'Sidebar search', exact: true });
  const fast = probe(root, { transitionDuration: 'var(--ki-motion-duration-fast)' });
  const pressDefault = probe(root, { backgroundColor: 'var(--ki-mobile-nav-item-active-bg)' });

  await preferences.emulateReducedMotion('no-preference');
  try {
    await expect
      .poll(() => matchMedia('(prefers-reduced-motion: no-preference)').matches)
      .toBe(true);
    await expect.element(search).toBeVisible();
    const link = search.element();
    if (!(link instanceof HTMLAnchorElement)) throw new Error('Missing destination link');
    const rest = colorsOf(link);
    expect(getComputedStyle(link).transitionProperty).toBe(
      'background-color, color, box-shadow, transform',
    );
    expect(Number.parseFloat(fast.transitionDuration)).toBeGreaterThan(0);
    expect(getComputedStyle(link).transitionDuration).toBe(
      Array(4).fill(fast.transitionDuration).join(', '),
    );

    await sidebarSearch.hover();
    const sidebarHover = colorsOf(sidebarSearch.element());
    expect(sidebarHover.backgroundColor).not.toBe(rest.backgroundColor);
    expect(pressDefault.backgroundColor).toBe(sidebarHover.backgroundColor);

    // Transition events, not a mid-fade colour read: they fire however slow
    // the round trip back from the pointer command is.
    const transitioned = new Set<string>();
    link.addEventListener('transitionrun', (event) => {
      transitioned.add(event.propertyName);
    });
    await search.hover();
    await expect.poll(() => [...transitioned].sort()).toEqual(['background-color', 'color']);
    await expect.poll(() => colorsOf(link)).toEqual(sidebarHover);

    await parkPointer();
    await expect.poll(() => colorsOf(link)).toEqual(rest);
    await preferences.emulateReducedMotion('reduce');
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    expect(getComputedStyle(link).transitionDuration).toBe('0s');
    transitioned.clear();
    await search.hover();
    expect(colorsOf(link)).toEqual(sidebarHover);
    expect([...transitioned]).toEqual([]);

    const pressedFill = 'rgb(220, 235, 250)';
    root.style.setProperty('--ki-mobile-nav-item-active-bg', pressedFill);
    link.addEventListener(
      'click',
      (event) => {
        event.preventDefault();
      },
      { once: true },
    );
    const down = new Promise<void>((resolve) => {
      link.addEventListener(
        'pointerdown',
        () => {
          resolve();
        },
        { once: true },
      );
    });
    const release = userEvent.click(link, { delay: 500 }).then(() => undefined);
    try {
      await Promise.race([down, release]);
      await expect
        .poll(() => colorsOf(link))
        .toEqual({ ...sidebarHover, backgroundColor: pressedFill });
    } finally {
      await release;
    }
    expect(colorsOf(link)).toEqual(sidebarHover);
  } finally {
    await preferences.emulateReducedMotion(null);
  }
});

it('S10 retains the Material 3 icon pill and floating bar with neutral hover', async () => {
  const root = mount();
  const nav = root.querySelector('ki-mobile-nav');
  if (!nav) throw new Error('Missing mobile navigation');
  const home = page.getByRole('link', { name: 'Home' });
  const search = page.getByRole('link', { name: 'Search' });

  await preferences.emulateReducedMotion('reduce');
  try {
    root.setAttribute('data-ki-theme', 'material3');
    nav.setAttribute('variant', 'floating');
    await expect.element(home).toBeVisible();
    await expect.element(search).toBeVisible();
    const indicator = home.element().querySelector('[part="indicator"]');
    if (!indicator) throw new Error('Missing current icon');
    const bar = page.getByRole('navigation').element();
    const icon = getComputedStyle(indicator);
    expect(icon.backgroundColor).not.toBe(transparent);
    expect(icon.outlineStyle).toBe('solid');
    expect(Number.parseFloat(icon.outlineWidth)).toBeGreaterThan(0);
    expect(Number.parseFloat(icon.borderRadius)).toBeGreaterThanOrEqual(
      indicator.getBoundingClientRect().height / 2,
    );
    expect(Number.parseFloat(getComputedStyle(bar).borderRadius)).toBeGreaterThanOrEqual(
      bar.getBoundingClientRect().height / 2,
    );
    expect(getComputedStyle(home.element()).backgroundColor).toBe(transparent);
    const rest = colorsOf(search.element());
    await search.hover();
    expect(colorsOf(search.element())).toEqual(rest);
  } finally {
    await preferences.emulateReducedMotion(null);
  }
});
