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

it('S6 distinguishes the current destination with a token override and in forced colours', async () => {
  const root = mount();
  const themedFill = 'rgb(220, 235, 250)';
  const home = page.getByRole('link', { name: 'Home' });
  const search = page.getByRole('link', { name: 'Search' });
  await preferences.emulateReducedMotion('reduce');
  try {
    root.style.setProperty('--ki-mobile-nav-item-current-bg', themedFill);
    await expect.element(home).toBeVisible();
    await expect.element(search).toBeVisible();
    expect(getComputedStyle(home.element()).backgroundColor).toBe(themedFill);

    await preferences.emulateForcedColors('active');
    const forcedColors = matchMedia('(forced-colors: active)');
    if (navigator.userAgent.includes('Chrome/')) {
      await expect.poll(() => forcedColors.matches).toBe(true);
    }
    if (forcedColors.matches) {
      const current = home.element().querySelector('[part="indicator"]');
      const ordinary = search.element().querySelector('[part="indicator"]');
      if (!current || !ordinary) throw new Error('Missing icon indicators');
      expect(getComputedStyle(current).backgroundColor).not.toBe(
        getComputedStyle(ordinary).backgroundColor,
      );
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

const colorsOf = (element: Element) => {
  const { backgroundColor, color } = getComputedStyle(element);
  return { backgroundColor, color };
};

it.each(['light', 'dark'])(
  'S8 onmars %s matches the current sidebar row in both variants',
  async (scheme) => {
    const root = mount();
    const nav = root.querySelector('ki-mobile-nav');
    if (!nav) throw new Error('Missing mobile navigation');
    mountSidebar(root);
    const bar = page.getByRole('navigation', { name: 'Main' });
    const home = page.getByRole('link', { name: 'Home', exact: true });
    const sidebarHome = page.getByRole('link', { name: 'Sidebar home', exact: true });
    const cardTreatment = document.createElement('div');
    cardTreatment.style.borderRadius = 'var(--ki-card-radius)';
    cardTreatment.style.boxShadow = 'var(--ki-elevation-e3)';
    cardTreatment.style.marginBlock = 'var(--ki-space-xs)';
    cardTreatment.style.marginInline = 'var(--ki-space-xxs)';
    root.append(cardTreatment);

    await preferences.emulateReducedMotion('reduce');
    try {
      root.setAttribute('data-ki-color-scheme', scheme);
      await expect.element(home).toBeVisible();
      await expect.element(sidebarHome).toBeVisible();
      const sidebarStyle = getComputedStyle(sidebarHome.element());
      const paintedLink = getComputedStyle(home.element());
      const treatment = getComputedStyle(cardTreatment);
      expect(colorsOf(home.element())).toEqual(colorsOf(sidebarHome.element()));
      expect(paintedLink.borderRadius).toBe(sidebarStyle.borderRadius);
      expect(paintedLink.marginBlock).toBe(treatment.marginBlock);
      expect(paintedLink.marginInline).toBe(treatment.marginInline);

      const indicator = home.element().querySelector('[part="indicator"]');
      if (!indicator) throw new Error('Missing current icon');
      expect(getComputedStyle(indicator).backgroundColor).toBe('rgba(0, 0, 0, 0)');
      expect(getComputedStyle(indicator).outlineWidth).toBe('0px');
      expect(getComputedStyle(indicator).color).toBe(paintedLink.color);

      nav.setAttribute('variant', 'floating');
      await expect.poll(() => getComputedStyle(bar.element()).boxShadow).toBe(treatment.boxShadow);
      expect(getComputedStyle(bar.element()).borderRadius).toBe(treatment.borderRadius);
      expect(colorsOf(home.element())).toEqual(colorsOf(sidebarHome.element()));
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

  await preferences.emulateReducedMotion('no-preference');
  try {
    await expect.element(search).toBeVisible();
    expect(
      Number.parseFloat(getComputedStyle(search.element()).transitionDuration),
    ).toBeGreaterThan(0);
    await preferences.emulateReducedMotion('reduce');
    expect(getComputedStyle(search.element()).transitionDuration).toBe('0s');

    const rest = colorsOf(search.element());
    await sidebarSearch.hover();
    const sidebarHover = colorsOf(sidebarSearch.element());
    await search.hover();
    expect(colorsOf(search.element())).toEqual(sidebarHover);
    expect(sidebarHover.backgroundColor).not.toBe(rest.backgroundColor);

    const pressedFill = 'rgb(220, 235, 250)';
    root.style.setProperty('--ki-mobile-nav-item-active-bg', pressedFill);
    const link = search.element();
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
    expect(icon.backgroundColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(icon.outlineStyle).toBe('solid');
    expect(Number.parseFloat(icon.outlineWidth)).toBeGreaterThan(0);
    expect(Number.parseFloat(icon.borderRadius)).toBeGreaterThanOrEqual(
      indicator.getBoundingClientRect().height / 2,
    );
    expect(Number.parseFloat(getComputedStyle(bar).borderRadius)).toBeGreaterThanOrEqual(
      bar.getBoundingClientRect().height / 2,
    );
    expect(getComputedStyle(home.element()).backgroundColor).toBe('rgba(0, 0, 0, 0)');
    const rest = colorsOf(search.element());
    await search.hover();
    expect(colorsOf(search.element())).toEqual(rest);
  } finally {
    await preferences.emulateReducedMotion(null);
  }
});
