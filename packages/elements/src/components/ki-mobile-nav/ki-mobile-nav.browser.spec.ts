import { settleAnimations } from '../../../browser-tests/modes';
import { expectFocusRing } from '../../../browser-tests/design-rules';
// @spec:119-ki-mobile-nav
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as defineMobileNavItem } from '../../../dist/components/ki-mobile-nav-item.js';
import { defineCustomElement as defineMobileNav } from '../../../dist/components/ki-mobile-nav.js';
import '../../../icons/circle-user.js';
import '../../../icons/house.js';
import '../../../icons/inbox.js';
import '../../../icons/search.js';

const tokens = document.createElement('style');
let fixture: HTMLElement | undefined;

beforeAll(() => {
  defineMobileNav();
  defineMobileNavItem();
  defineButton();
  tokens.textContent = tokensCss + material3Css;
  document.head.append(tokens);
});

afterEach(async () => {
  fixture?.remove();
  fixture = undefined;
  await page.viewport(414, 896);
  await parkPointer();
});

afterAll(() => {
  tokens.remove();
});

function mount(content = '', attributes = '', extraItems = ''): HTMLElement {
  fixture = document.createElement('main');
  fixture.innerHTML = `
    ${content}
    <ki-mobile-nav ${attributes}>
      <ki-mobile-nav-item href="#mobile-home" icon-name="house" current>Home</ki-mobile-nav-item>
      <ki-mobile-nav-item href="#mobile-search" icon-name="search">Search</ki-mobile-nav-item>
      <ki-mobile-nav-item href="#mobile-inbox" icon-name="inbox">Inbox</ki-mobile-nav-item>
      ${extraItems}
    </ki-mobile-nav>
  `;
  document.body.append(fixture);
  return fixture;
}

it('S1 shows all five labels and full-size links in a bar at the viewport edge', async () => {
  await page.viewport(320, 640);
  mount(
    '',
    '',
    `
    <ki-mobile-nav-item href="#mobile-settings" icon-name="settings">Settings</ki-mobile-nav-item>
    <ki-mobile-nav-item href="#mobile-profile" icon-name="circle-user">Profile</ki-mobile-nav-item>
  `,
  );

  const bar = page.getByRole('navigation', { name: 'Main' });
  await expect.element(bar).toBeVisible();
  const links = page.getByRole('link');
  await expect.poll(() => links.elements().length).toBe(5);

  const rect = bar.element().getBoundingClientRect();
  expect(Math.abs(rect.left)).toBeLessThan(0.5);
  expect(Math.abs(rect.right - document.documentElement.clientWidth)).toBeLessThan(0.5);
  expect(Math.abs(rect.bottom - window.innerHeight)).toBeLessThan(0.5);

  for (const name of ['Home', 'Search', 'Inbox', 'Settings', 'Profile']) {
    const link = page.getByRole('link', { name, exact: true });
    await expect.element(link).toBeVisible();
    const label = link.element().querySelector('slot');
    expect(
      label
        ?.assignedNodes()
        .map((node) => node.textContent)
        .join('')
        .trim(),
    ).toBe(name);
    expect(label?.parentElement?.getBoundingClientRect().height).toBeGreaterThan(0);
    const target = link.element().getBoundingClientRect();
    expect(target.width).toBeGreaterThanOrEqual(48);
    expect(target.height).toBeGreaterThanOrEqual(48);
  }
});

it('S2 insets the floating bar and lets the final content scroll above it', async () => {
  await page.viewport(320, 640);
  const root = mount(
    '<div style="block-size:140vh"></div><div id="mobile-last">Last content</div>',
    'variant="floating"',
  );
  root.style.setProperty('--ki-mobile-nav-item-font-size', '1.25rem');
  const first = root.querySelector('ki-mobile-nav-item');
  if (first) first.textContent = 'Subscriber preferences and alerts';
  const bar = page.getByRole('navigation');
  await expect.element(bar).toBeVisible();
  await expect
    .element(page.getByRole('link', { name: 'Subscriber preferences and alerts' }))
    .toBeVisible();
  const rect = bar.element().getBoundingClientRect();
  expect(rect.left).toBeGreaterThan(0);
  expect(rect.right).toBeLessThan(document.documentElement.clientWidth);
  expect(rect.bottom).toBeLessThan(window.innerHeight);
  expect(rect.height).toBeGreaterThan(66);

  const last = root.querySelector('#mobile-last');
  expect(last).toBeInstanceOf(HTMLElement);
  await expect
    .poll(() => {
      window.scrollTo(0, document.documentElement.scrollHeight);
      return (
        (last?.getBoundingClientRect().bottom ?? Infinity) <=
        bar.element().getBoundingClientRect().top + 0.5
      );
    })
    .toBe(true);
});

it('S3 hides the bar during keyboard occlusion and restores it when the viewport recovers', async () => {
  const root = mount('<input aria-label="Search destinations">');
  const bar = page.getByRole('navigation');
  await expect.element(bar).toBeVisible();
  const input = root.querySelector('input');
  const viewport = window.visualViewport;
  if (!input || !viewport) throw new Error('Missing editable field or VisualViewport');

  const height = viewport.height;
  const before = Object.getOwnPropertyDescriptor(viewport, 'height');
  const resize = (value: number) => {
    Object.defineProperty(viewport, 'height', { configurable: true, get: () => value });
    viewport.dispatchEvent(new Event('resize'));
  };

  try {
    resize(height - 300);
    await expect.element(bar).toBeVisible();
    resize(height);
    input.focus();
    await expect.element(bar).toBeVisible();
    resize(height - 300);
    await expect.element(bar).not.toBeInTheDocument();
    input.blur();
    await Promise.resolve();
    await expect.element(bar).not.toBeInTheDocument();
    resize(height);
    await expect.element(bar).toBeVisible();
  } finally {
    if (before) Object.defineProperty(viewport, 'height', before);
    else Reflect.deleteProperty(viewport, 'height');
  }
});

it('S4 tabs through native links, reverses direction, and follows the Inbox link with Enter', async () => {
  mount(
    '<button type="button" tabindex="0">Before</button><p id="mobile-inbox">Inbox destination</p>',
  );
  const home = page.getByRole('link', { name: 'Home' });
  const search = page.getByRole('link', { name: 'Search' });
  const inbox = page.getByRole('link', { name: 'Inbox' });
  await expect.element(inbox).toBeVisible();
  const expectFocus = async (link: Element) => {
    await expect
      .poll(() => {
        const host = document.activeElement;
        return host?.shadowRoot?.activeElement === link;
      })
      .toBe(true);
  };

  const url = location.href;
  try {
    await page.getByRole('button', { name: 'Before' }).click();
    await userEvent.keyboard('{Tab}');
    await expectFocus(home.element());
    expect(home.element().matches(':focus-visible')).toBe(true);
    expect(Number.parseFloat(getComputedStyle(home.element()).outlineWidth)).toBeGreaterThan(0);
    await userEvent.keyboard('{Tab}');
    await expectFocus(search.element());
    await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
    await expectFocus(home.element());
    await userEvent.keyboard('{Tab}{Tab}');
    await expectFocus(inbox.element());
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => location.hash).toBe('#mobile-inbox');
  } finally {
    history.replaceState(history.state, '', url);
  }
});

/** The edges of the bar's own box: inside its border and above the bottom safe area. */
function barEdges(bar: Element): { top: number; bottom: number } {
  const style = getComputedStyle(bar);
  const rect = bar.getBoundingClientRect();
  return {
    top: rect.top + Number.parseFloat(style.borderTopWidth),
    bottom:
      rect.bottom -
      Number.parseFloat(style.borderBottomWidth) -
      Number.parseFloat(style.paddingBottom),
  };
}

const barHeight = (bar: Element): number => {
  const { top, bottom } = barEdges(bar);
  return bottom - top;
};

it.each(['light', 'dark'])(
  'S11 makes the onmars %s bar as tall as an extra-large button and keeps Material 3 at 64 px',
  async (scheme) => {
    await page.viewport(320, 640);
    const root = mount(
      '<ki-button size="xl">Save</ki-button>',
      '',
      '<ki-mobile-nav-item href="#mobile-profile" icon-name="circle-user" count="125">Profile</ki-mobile-nav-item>',
    );
    root.setAttribute('data-ki-color-scheme', scheme);
    const nav = root.querySelector('ki-mobile-nav');
    if (!nav) throw new Error('Missing mobile navigation');
    const bar = page.getByRole('navigation', { name: 'Main' });
    const button = page.getByRole('button', { name: 'Save' });
    await expect.element(bar).toBeVisible();
    await expect.element(button).toBeVisible();
    await expect.poll(() => page.getByRole('link').elements().length).toBe(4);
    expect(getComputedStyle(root).colorScheme).toBe(scheme);
    const extraLarge = button.element().getBoundingClientRect().height;
    expect(extraLarge).toBeGreaterThan(0);

    const show = (variant: 'fixed' | 'floating') => {
      if (variant === 'floating') nav.setAttribute('variant', 'floating');
      else nav.removeAttribute('variant');
    };

    for (const variant of ['fixed', 'floating'] as const) {
      show(variant);
      await expect
        .poll(() =>
          variant === 'floating'
            ? bar.element().getBoundingClientRect().height
            : barHeight(bar.element()),
        )
        .toBeCloseTo(extraLarge, 1);
      const edges = barEdges(bar.element());
      for (const link of page.getByRole('link').elements()) {
        const target = link.getBoundingClientRect();
        expect(target.width).toBeGreaterThanOrEqual(48);
        expect(target.height).toBeGreaterThanOrEqual(48);
        const inset = variant === 'floating' ? 3 : 4;
        expect(target.top - edges.top).toBeGreaterThanOrEqual(inset);
        expect(edges.bottom - target.bottom).toBeGreaterThanOrEqual(inset);
      }
    }

    root.setAttribute('data-ki-theme', 'material3');
    for (const variant of ['fixed', 'floating'] as const) {
      show(variant);
      await expect.poll(() => barHeight(bar.element())).toBeCloseTo(64, 1);
    }
  },
);

it('S16 fits floating destinations to their density with a visible focus ring', async () => {
  const root = mount('', 'variant="floating"');
  const bar = page.getByRole('navigation');
  const search = page.getByRole('link', { name: 'Search' });
  const home = page.getByRole('link', { name: 'Home' });
  await expect.element(search).toBeVisible();
  expect(bar.element().getBoundingClientRect().height).toBe(56);
  expect(search.element().getBoundingClientRect().height).toBe(48);
  await userEvent.tab();
  await userEvent.tab();
  await settleAnimations();
  expectFocusRing(search.element());
  root.dataset.kiDensity = 'compact';
  expect(search.element().getBoundingClientRect().height).toBe(40);
  root.dataset.kiDensity = 'touch';
  expect(search.element().getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  expect(home.element().getBoundingClientRect().right).toBeLessThanOrEqual(
    search.element().getBoundingClientRect().left,
  );
});
