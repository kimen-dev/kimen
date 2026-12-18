import { settleAnimations } from '../../../browser-tests/modes';
import { expectFocusRing } from '../../../browser-tests/design-rules';
import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:105-ki-top-nav
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { render } from '@stencil/core';
import { afterAll, afterEach, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineCustomElement as defineButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as defineCounter } from '../../../dist/components/ki-counter.js';
import { defineCustomElement as defineIconButton } from '../../../dist/components/ki-icon-button.js';
import { defineCustomElement as defineInput } from '../../../dist/components/ki-input.js';
import { defineCustomElement } from '../../../dist/components/ki-top-nav.js';
import { expectFocused } from '../../../browser-tests/release-focus';
import { SearchAppBar } from './ki-top-nav.stories';

const { ariaSnapshotByRole } = commands as unknown as {
  ariaSnapshotByRole: (role: 'navigation' | 'menu', name: string) => Promise<string>;
};
const media = commands as unknown as {
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};
const styles = document.createElement('style');
const fixture = document.createElement('div');
const links = `
  <a href="#overview" tabindex="0">Overview</a>
  <a href="#projects" tabindex="0" aria-current="page">Projects</a>
  <a href="#reports" tabindex="0">Reports</a>
  <a href="#teams" tabindex="0">Teams</a>
  <a href="#settings" tabindex="0">Settings</a>`;
const brand = '<a slot="brand" href="#home" tabindex="0">Kimen</a>';
const notifications = `<ki-icon-button slot="actions" variant="ghost" label="Notifications, 3 unread">
  <ki-counter slot="counter" value="3"></ki-counter>
</ki-icon-button>`;
const actions = ['Share', 'Edit', 'Pin', 'Archive', 'Export']
  .map((name) => `<button type="button" slot="actions" tabindex="0">${name}</button>`)
  .join('');

beforeAll(() => {
  defineCustomElement();
  defineButton();
  defineCounter();
  defineIconButton();
  defineInput();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  document.body.append(fixture);
});

beforeEach(async () => {
  await page.viewport(912, 700);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('dir');
  await page.viewport(414, 896);
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mountHeader(attributes = '', content = brand + links + notifications): HTMLElement {
  fixture.innerHTML = `<ki-top-nav ${attributes}>${content}</ki-top-nav>`;
  return required(fixture.querySelector<HTMLElement>('ki-top-nav'));
}

function wideHeader(): HTMLElement {
  return mountHeader('collapse-at="1px" style="inline-size: 44rem"');
}

function narrowHeader(attributes = ''): HTMLElement {
  return mountHeader(`style="inline-size: 21rem" ${attributes}`);
}

function screen(attributes = '', slotted = ''): string {
  return `<ki-top-nav variant="app-bar" title="Release notes" subtitle="Version 2.4" ${attributes}>
    <button type="button" slot="leading" tabindex="0">Back</button>${slotted}
  </ki-top-nav>`;
}

function mountScrollBar(attributes: string): { scroller: HTMLElement; bar: HTMLElement } {
  fixture.innerHTML = `<div style="block-size: 20rem; overflow-y: auto">
    ${screen(`sticky ${attributes}`)}<main style="block-size: 70rem">Release notes content</main>
  </div>`;
  return {
    scroller: fixture.firstElementChild as HTMLElement,
    bar: required(fixture.querySelector<HTMLElement>('ki-top-nav')),
  };
}

function required<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Missing TopNav fixture');
  return value;
}

// The theme's collapsed bar height, resolved where the bar inherits its tokens.
function appBarHeight(scope: HTMLElement): number {
  const probe = document.createElement('div');
  probe.style.blockSize = 'var(--ki-app-bar-height)';
  scope.append(probe);
  const { height } = probe.getBoundingClientRect();
  probe.remove();
  return height;
}

function part(host: HTMLElement, name: string): HTMLElement {
  const element = host.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!element) throw new Error(`Missing TopNav part ${name}`);
  return element;
}

function nativeButton(host: HTMLElement, label: string): HTMLButtonElement {
  const control = host.shadowRoot?.querySelector<HTMLButtonElement>(
    `button[aria-label="${label}"]`,
  );
  if (!control) throw new Error(`Missing TopNav button ${label}`);
  return control;
}

const navigation = () => page.getByRole('button', { name: 'Open navigation' });
const overflow = () => page.getByRole('button', { name: 'More actions' });
const heading = () => page.getByRole('heading', { name: 'Release notes' });
// Reads Playwright's snapshot of the Main landmark. In WebKit, page.getByRole
// skips checkVisibility and still finds links slotted into the closed panel.
const mainExposesLinks = async () =>
  /- link\b/.test(await ariaSnapshotByRole('navigation', 'Main'));

it('S1: shows five primary links and a current-page indicator on a wide bar', async () => {
  const host = wideHeader();
  await expect.element(page.getByRole('link', { name: 'Kimen' })).toBeVisible();
  const nav = page.getByRole('navigation', { name: 'Main' });
  const destinations = page.getByRole('link', {
    name: /^(Overview|Projects|Reports|Teams|Settings)$/,
  });
  await expect.element(destinations).toHaveLength(5);
  for (const destination of destinations.elements()) {
    expect(destination.assignedSlot?.closest('nav')).toBe(nav.element());
  }
  await expect.element(page.getByRole('button', { name: 'Notifications, 3 unread' })).toBeVisible();
  const current = required(host.querySelector('[aria-current="page"]'));
  expect(Number.parseFloat(getComputedStyle(current).borderBlockEndWidth)).toBeGreaterThanOrEqual(
    2,
  );
});

// Integrator feedback 0.1.1, item 4: a page rule on every `a` outranks the
// bar's ::slotted() link styles (CSS Scoping). The common reset
// `a { color: inherit }` must leave the links in the bar's item ink.
it('S1: keeps the item ink on its links under a page `a { color: inherit }` rule', async () => {
  const host = wideHeader();
  const overview = required(host.querySelector<HTMLElement>('a[href="#overview"]'));
  await expect.element(page.getByRole('link', { name: 'Overview' })).toBeVisible();
  const ink = getComputedStyle(overview).color;
  const reset = document.createElement('style');
  reset.textContent = 'a { color: inherit; text-decoration: underline; }';
  document.head.append(reset);
  try {
    expect(getComputedStyle(overview).color).toBe(ink);
    host.setAttribute('collapse-at', '60rem');
    await navigation().click();
    await expect.element(page.getByRole('link', { name: 'Overview' })).toBeVisible();
    expect(getComputedStyle(overview).color).toBe(ink);
  } finally {
    reset.remove();
  }
});

it('S2: responds to the authored CSS breakpoint and preserves the actual links', async () => {
  const host = mountHeader('collapse-at="30em" style="inline-size: 40rem"');
  await expect.element(page.getByRole('link', { name: 'Overview' })).toBeVisible();
  host.style.inlineSize = '21rem';
  await expect.element(navigation()).toBeVisible();
  const panel = part(host, 'links');
  await expect.element(panel).not.toBeVisible();
  expect(await mainExposesLinks()).toBe(false);
  await navigation().click();
  const items = page.getByRole('link', { name: /^(Overview|Projects|Reports|Teams|Settings)$/ });
  await expect.element(items).toHaveLength(5);
  expect(items.elements()).toEqual([...host.querySelectorAll('a:not([slot])')]);
  for (const item of items.elements()) {
    expect(item.assignedSlot?.closest('[part~="links"]')).toBe(panel);
  }
  await expect
    .poll(() => {
      const trigger = navigation().element().getBoundingClientRect();
      const box = panel.getBoundingClientRect();
      return Math.abs(box.top - trigger.bottom) <= 0.5 && Math.abs(box.left - trigger.left) <= 0.5;
    })
    .toBe(true);
  await expect.element(page.getByRole('link', { name: 'Kimen' })).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Notifications, 3 unread' })).toBeVisible();

  host.style.inlineSize = '40rem';
  await expect.element(page.getByRole('link', { name: 'Overview' })).toBeVisible();
  expect(host.querySelector('a[href="#overview"]')?.getAttribute('tabindex')).toBe('0');
  await expect.element(navigation()).not.toBeInTheDocument();
  host.removeAttribute('collapse-at');
  await expect.element(navigation()).toBeVisible();
});

// Integrator feedback 0.1.1, item 2: a header with no collapse-at attribute
// must fold at the 48rem default on a phone-width page.
it('S2: folds at the default 48rem breakpoint on a 375px page with no collapse-at', async () => {
  await page.viewport(375, 700);
  const host = mountHeader();

  await expect.element(navigation()).toBeVisible();
  expect(host.hasAttribute('collapse-at')).toBe(false);
  await expect.element(part(host, 'links')).not.toBeVisible();
  expect(await mainExposesLinks()).toBe(false);
});

// The breakpoint is the width the bar lays out in. A page-wide
// `* { box-sizing: border-box }` and a container class with padding on the
// host gave a 50rem box with a 46rem row that still never folded.
it('S2: measures the breakpoint against the row, whatever box-sizing the page gives the host', async () => {
  const host = mountHeader(
    'style="box-sizing: border-box; inline-size: 50rem; padding-inline: 2rem"',
  );

  await expect.element(navigation()).toBeVisible();
  host.style.boxSizing = 'content-box';
  await expect.element(navigation()).not.toBeInTheDocument();
  await expect.element(page.getByRole('link', { name: 'Overview' })).toBeVisible();
});

// Integrator feedback 0.1.1, item 3: laid edge to edge, the bar widened its
// scroll container by the 1px status region a trailing icon button keeps
// just past its inline end.
it('S2: a bar flush with its container never widens it', async () => {
  fixture.innerHTML = `<div style="inline-size: 21rem; overflow-x: auto">
    <ki-top-nav style="--ki-top-nav-padding-inline: 0">${brand}${links}${notifications}</ki-top-nav>
  </div>`;
  const scroller = required(fixture.firstElementChild as HTMLElement | null);
  const host = required(scroller.querySelector<HTMLElement>('ki-top-nav'));
  await expect.element(navigation()).toBeVisible();
  await expect.element(page.getByRole('button', { name: 'Notifications, 3 unread' })).toBeVisible();

  expect(scroller.scrollWidth).toBe(scroller.clientWidth);
  await navigation().click();
  const panel = part(host, 'links');
  await expect.element(panel).toBeVisible();
  await userEvent.keyboard('{Escape}');
  await expect.element(panel).not.toBeVisible();
  expect(scroller.scrollWidth).toBe(scroller.clientWidth);
});

it('S3: keeps three direct actions and exposes the remaining two in order', async () => {
  fixture.innerHTML = screen('', actions);
  await overflow().click();
  for (const name of ['Share', 'Edit', 'Pin']) {
    await expect.element(page.getByRole('button', { name })).toBeVisible();
  }
  const items = page.getByRole('menu').getByRole('menuitem');
  await expect.element(items).toHaveLength(2);
  expect(items.elements().map((item) => item.textContent)).toEqual(['Archive', 'Export']);
  // The action overflow keeps the menu pattern that the header disclosure dropped.
  expect(await ariaSnapshotByRole('menu', 'More actions')).toMatch(
    /- menu "More actions":\s+- menuitem "Archive"\s+- menuitem "Export"/,
  );
});

// Material 3 keeps its fixed 152px expanded and 64px collapsed heights; onmars
// fits the title rows and collapses to its own app bar height.
it.each([
  { theme: 'onmars', expandedRem: null, mediumRem: null },
  { theme: 'material3', expandedRem: 9.5, mediumRem: 4 },
])(
  'S4: collapses the $theme XL bar to its medium height inside a nested scroller',
  async ({ theme, expandedRem, mediumRem }) => {
    const { scroller, bar } = mountScrollBar('size="xl" scroll-behavior="collapse"');
    if (theme === 'material3') scroller.setAttribute('data-ki-theme', 'material3');
    await expect.element(heading()).toBeVisible();
    const surface = part(bar, 'bar');
    const rem = Number.parseFloat(getComputedStyle(document.documentElement).fontSize);
    const medium = appBarHeight(scroller);
    if (mediumRem !== null) expect(Math.abs(medium - mediumRem * rem)).toBeLessThanOrEqual(0.5);
    const expanded = surface.getBoundingClientRect().height;
    if (expandedRem !== null)
      expect(Math.abs(expanded - expandedRem * rem)).toBeLessThanOrEqual(0.5);
    expect(expanded).toBeGreaterThan(medium);
    expect((heading().element() as HTMLElement).getBoundingClientRect().top).toBeGreaterThan(
      page.getByRole('button', { name: 'Back' }).element().getBoundingClientRect().bottom,
    );
    scroller.scrollTop = 160;
    await expect
      .poll(() => Math.abs(surface.getBoundingClientRect().height - medium) <= 0.5)
      .toBe(true);
    expect((heading().element() as HTMLElement).getBoundingClientRect().top).toBeLessThan(
      page.getByRole('button', { name: 'Back' }).element().getBoundingClientRect().bottom,
    );
    expect(
      Math.abs(surface.getBoundingClientRect().top - scroller.getBoundingClientRect().top),
    ).toBeLessThanOrEqual(0.5);
    scroller.scrollTop = 0;
    await expect
      .poll(() => Math.abs(surface.getBoundingClientRect().height - expanded) <= 0.5)
      .toBe(true);
  },
);

it.each(['lg', 'xl'])(
  'S29: a %s app bar keeps its heading clear of the controls row',
  async (size) => {
    const fillRow = 'style="box-sizing: border-box; block-size: var(--ki-app-bar-height)"';
    fixture.innerHTML = `<ki-top-nav variant="app-bar" size="${size}" title="Release notes" subtitle="Version 2.4" sticky>
    <button slot="leading" ${fillRow}>Back</button>
    <button slot="actions" ${fillRow}>Share</button>
  </ki-top-nav>
  <div aria-hidden="true" style="block-size: var(--ki-layout-spacing-xl)"></div>`;
    const host = required(fixture.querySelector<HTMLElement>('ki-top-nav'));
    const spacing = required(host.nextElementSibling).getBoundingClientRect().height;
    const titleSpacing = () => {
      const controlsEnd = Math.max(
        page.getByRole('button', { name: 'Back' }).element().getBoundingClientRect().bottom,
        page.getByRole('button', { name: 'Share' }).element().getBoundingClientRect().bottom,
      );
      const titleStart = heading().element().getBoundingClientRect().top;
      const subtitleEnd = part(host, 'subtitle').getBoundingClientRect().bottom;
      const barEnd = part(host, 'bar').getBoundingClientRect().bottom;
      return Math.min(titleStart - controlsEnd, barEnd - subtitleEnd);
    };

    await media.emulateReducedMotion('reduce');
    try {
      await expect.element(heading()).toBeVisible();
      await expect.element(page.getByText('Version 2.4')).toBeVisible();
      expect(spacing).toBeGreaterThan(0);
      await expect.poll(titleSpacing).toBeGreaterThanOrEqual(spacing - 0.5);

      host.style.setProperty('--ki-typography-line-height-body-1', '3rem');
      await expect.poll(titleSpacing).toBeGreaterThanOrEqual(spacing - 0.5);
    } finally {
      await media.emulateReducedMotion(null);
    }
  },
);

it('S5: tints on nested scrolling at the same height, with a none opt-out', async () => {
  const { scroller, bar } = mountScrollBar('');
  await expect.element(heading()).toBeVisible();
  const surface = part(bar, 'bar');
  const fill = getComputedStyle(surface).backgroundColor;
  const height = surface.getBoundingClientRect().height;
  scroller.scrollTop = 120;
  await expect.poll(() => getComputedStyle(surface).backgroundColor).not.toBe(fill);
  expect(surface.getBoundingClientRect().height).toBeCloseTo(height);
  bar.setAttribute('scroll-behavior', 'none');
  await expect.poll(() => getComputedStyle(surface).backgroundColor).toBe(fill);
});

it('S6: centers the single-action title across the whole bar and keeps wider or busier bars start-aligned', async () => {
  fixture.innerHTML = screen(
    'title-align="center" collapse-at="30rem" style="inline-size: 23rem"',
    '<button type="button" slot="actions" tabindex="0">Edit title</button>',
  );
  await expect.element(heading()).toBeVisible();
  const bar = required(fixture.querySelector<HTMLElement>('ki-top-nav'));
  const center = (element: Element): number => {
    const box = element.getBoundingClientRect();
    return box.left + box.width / 2;
  };
  await expect.poll(() => Math.abs(center(heading().element()) - center(bar)) <= 0.5).toBe(true);
  const secondAction = document.createElement('button');
  secondAction.type = 'button';
  secondAction.slot = 'actions';
  secondAction.textContent = 'Share';
  bar.append(secondAction);
  await expect.poll(() => getComputedStyle(heading().element()).textAlign).toBe('start');
  secondAction.remove();
  bar.style.inlineSize = '42rem';
  await expect.poll(() => getComputedStyle(heading().element()).textAlign).toBe('start');
});

it('S7: shows a usable search control and exposes the screen heading', async () => {
  fixture.innerHTML = screen('', '<input type="search" slot="search" aria-label="Find releases">');
  const search = page.getByRole('searchbox', { name: 'Find releases' });
  await search.fill('2.4');
  await expect.element(search).toHaveValue('2.4');
  await expect.element(heading()).toBeInTheDocument();
  expect(heading().elements()).toHaveLength(1);
});

it('S7: the Search App Bar story gives keyboard focus to a styled search field', async () => {
  render(SearchAppBar.render(), fixture);
  const leading = page.getByRole('button', { name: 'Back' });
  const search = page.getByRole('searchbox', { name: 'Search projects' });
  await expect.element(search).toBeVisible();
  (leading.element() as HTMLElement).focus();
  await userEvent.tab();
  await expectFocused(search);
  const field = fixture.querySelector('ki-input')?.shadowRoot?.querySelector('[part="field"]');
  if (!field) throw new Error('Missing Kimen search field');
  // The field fades its focus glow in: read the ring once the fade is over.
  await settleAnimations();
  expectFocusRing(field);
  await userEvent.keyboard('design');
  await expect.element(search).toHaveValue('design');
});

it('shrinks the collapsed header trigger in compact density and enlarges it for touch', async () => {
  const host = narrowHeader();
  await expect.element(navigation()).toBeVisible();
  const dimensions = () => {
    const { width, height } = navigation().element().getBoundingClientRect();
    return [width, height];
  };
  expect(dimensions()).toEqual([40, 40]);
  host.dataset.kiDensity = 'compact';
  await expect.poll(dimensions).toEqual([32, 32]);
  host.dataset.kiDensity = 'touch';
  await expect.poll(dimensions).toEqual([44, 44]);
});

it('S8: closes collapsed navigation with Escape and restores trigger focus', async () => {
  const host = narrowHeader();
  await expect.element(navigation()).toBeVisible();
  const trigger = nativeButton(host, 'Open navigation');
  trigger.focus();
  await userEvent.keyboard('[Space]');
  const overview = page.getByRole('link', { name: 'Overview' });
  await expect.element(overview).toBeVisible();
  // Vitest's toHaveFocus reads document.activeElement, which stops at the host.
  expect(host.shadowRoot?.activeElement).toBe(trigger);
  await userEvent.tab();
  await expectFocused(overview);
  await userEvent.keyboard('{Escape}');
  await expect.element(part(host, 'links')).not.toBeVisible();
  await expect.element(navigation()).toHaveAttribute('aria-expanded', 'false');
  expect(host.shadowRoot?.activeElement).toBe(trigger);
});

it('S32: tabs through the disclosure links in order and closes on leaving navigation', async () => {
  const host = narrowHeader();
  await expect.element(navigation()).toBeVisible();
  const trigger = nativeButton(host, 'Open navigation');
  trigger.focus();
  await userEvent.keyboard('{Enter}');
  await expect.element(navigation()).toHaveAttribute('aria-expanded', 'true');
  expect(host.shadowRoot?.activeElement).toBe(trigger);

  const overview = page.getByRole('link', { name: 'Overview' });
  await userEvent.tab();
  await expectFocused(overview);
  await userEvent.tab({ shift: true });
  expect(host.shadowRoot?.activeElement).toBe(trigger);
  await expect.element(navigation()).toHaveAttribute('aria-expanded', 'true');

  for (const name of ['Overview', 'Projects', 'Reports', 'Teams', 'Settings']) {
    await userEvent.tab();
    await expectFocused(page.getByRole('link', { name }));
  }
  await userEvent.tab();
  expect(document.activeElement?.getAttribute('label')).toBe('Notifications, 3 unread');
  await expect.element(navigation()).toHaveAttribute('aria-expanded', 'false');
  await expect.element(part(host, 'links')).not.toBeVisible();
});

it('S10: activates the original overflow control once and restores trigger focus', async () => {
  fixture.innerHTML = screen('', actions);
  const host = required(fixture.querySelector<HTMLElement>('ki-top-nav'));
  const archive = required(
    [...host.querySelectorAll('button')].find((button) => button.textContent === 'Archive'),
  );
  const activate = vi.fn(() => host.shadowRoot?.activeElement);
  archive.addEventListener('click', activate);
  await overflow().click();
  const item = page.getByRole('menuitem', { name: 'Archive' });
  await expect.element(item).toBeVisible();
  await expect.poll(() => host.shadowRoot?.activeElement === item.element()).toBe(true);
  const trigger = nativeButton(host, 'More actions');
  await userEvent.keyboard('{Enter}');
  expect(activate).toHaveBeenCalledTimes(1);
  expect(activate).toHaveReturnedWith(trigger);
  await expect.element(page.getByRole('menu')).not.toBeInTheDocument();
  expect(host.shadowRoot?.activeElement).toBe(trigger);
});

it('S11: lets a page-owned first skip link bypass the header', async () => {
  fixture.innerHTML = `<a href="#top-nav-content" tabindex="0">Skip to content</a>
    <ki-top-nav collapse-at="1px">${brand}${links}</ki-top-nav>
    <main id="top-nav-content" tabindex="-1">Content</main>`;
  const skip = page.getByRole('link', { name: 'Skip to content' });
  expect(fixture.querySelector('a, button')).toBe(skip.element());
  (skip.element() as HTMLAnchorElement).focus();
  await userEvent.keyboard('{Enter}');
  await expectFocused(page.getByRole('main'));
});

it('S12: exposes the named landmark, current page and notification count and passes axe', async () => {
  wideHeader();
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect.element(nav).toHaveLength(1);
  const current = page.getByRole('link', { name: 'Projects' });
  await expect.element(current).toHaveAttribute('aria-current', 'page');
  expect(current.element().assignedSlot?.closest('nav')).toBe(nav.element());
  await expect.element(page.getByRole('button', { name: 'Notifications, 3 unread' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S30: exposes disclosure links inside the named landmark and passes axe open and closed', async () => {
  await page.viewport(375, 700);
  const host = mountHeader(
    'label="Principal" navigation-label="Abrir navegación" collapse-at="60rem"',
    brand + '<a href="#uno" aria-current="page">Uno</a><a href="#dos">Dos</a>',
  );
  const trigger = page.getByRole('button', { name: 'Abrir navegación' });
  const tree = () => ariaSnapshotByRole('navigation', 'Principal');
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect.element(trigger).not.toHaveAttribute('aria-haspopup');
  const controls = required(trigger.element().getAttribute('aria-controls'));
  const panel = part(host, 'links');
  expect(panel.id).toBe(controls);
  expect(panel.closest('nav')).toBe(page.getByRole('navigation', { name: 'Principal' }).element());
  const closed = await tree();
  expect(closed).toContain('navigation "Principal"');
  expect(closed).toContain('button "Abrir navegación"');
  expect(closed).not.toMatch(/- (?:link|menu\w*)\b/);
  await expectAccessible(fixture);

  await trigger.click();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  await expect.element(trigger).toHaveAttribute('aria-controls', controls);
  await expect.element(trigger).not.toHaveAttribute('aria-haspopup');
  const open = await tree();
  expect(open).toContain('navigation "Principal"');
  expect(open).toContain('button "Abrir navegación" [expanded]');
  expect(open).toMatch(/- link "Uno"[\s\S]*- link "Dos"/);
  expect(open).not.toMatch(/- menu\w*\b/);
  // Playwright's snapshot serializes link roles but omits aria-current.
  await expect
    .element(page.getByRole('link', { name: 'Uno' }))
    .toHaveAttribute('aria-current', 'page');
  await expectAccessible(fixture);

  await trigger.click();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  expect(await tree()).not.toMatch(/- (?:link|menu\w*)\b/);
  await expectAccessible(fixture);
});

it('S31: never writes an attribute on the authored links across disclosure states and resizing', async () => {
  const host = mountHeader(
    'collapse-at="30rem" style="inline-size: 40rem"',
    '<a href="#uno" aria-current="page">Uno</a><a href="#dos" role="link" tabindex="-1">Dos</a>',
  );
  const uno = page.getByRole('link', { name: 'Uno' });
  await expect.element(uno).toBeVisible();
  const authored = [...host.querySelectorAll('a')];
  const attributes = () =>
    authored.map((link) => link.getAttributeNames().map((name) => [name, link.getAttribute(name)]));
  expect(attributes()).toEqual([
    [
      ['href', '#uno'],
      ['aria-current', 'page'],
    ],
    [
      ['href', '#dos'],
      ['role', 'link'],
      ['tabindex', '-1'],
    ],
  ]);
  const before = attributes();
  const records: MutationRecord[] = [];
  const observer = new MutationObserver((delivered) => {
    records.push(...delivered);
  });
  for (const link of authored) observer.observe(link, { attributes: true });
  // Name every write the observer saw, so a failure says which link and attribute.
  const expectNoWrites = (): void => {
    const writes = [...records, ...observer.takeRecords()].map(
      (record) => `${(record.target as Element).textContent} ${record.attributeName ?? ''}`,
    );
    expect(writes).toEqual([]);
    expect(attributes()).toEqual(before);
  };

  try {
    host.style.inlineSize = '21rem';
    await expect.element(navigation()).toHaveAttribute('aria-expanded', 'false');
    expectNoWrites();
    await navigation().click();
    await expect.element(navigation()).toHaveAttribute('aria-expanded', 'true');
    expectNoWrites();
    await navigation().click();
    await expect.element(navigation()).toHaveAttribute('aria-expanded', 'false');
    expectNoWrites();

    // S32 covers the Tab order. WebKit leaves a link with no tabindex out of
    // it, and this link must keep no tabindex.
    await navigation().click();
    required(authored[0]).focus();
    expect(document.activeElement).toBe(authored[0]);
    await userEvent.keyboard('{Escape}');
    await expect.element(navigation()).toHaveAttribute('aria-expanded', 'false');
    expect(host.shadowRoot?.activeElement).toBe(nativeButton(host, 'Open navigation'));
    expectNoWrites();

    // Widen across collapse-at while open, then collapse and widen again.
    await navigation().click();
    await expect.element(navigation()).toHaveAttribute('aria-expanded', 'true');
    host.style.inlineSize = '40rem';
    await expect.element(navigation()).not.toBeInTheDocument();
    await expect.element(uno).toBeVisible();
    expectNoWrites();
    host.style.inlineSize = '21rem';
    await expect.element(navigation()).toHaveAttribute('aria-expanded', 'false');
    host.style.inlineSize = '40rem';
    await expect.element(navigation()).not.toBeInTheDocument();
    expectNoWrites();
  } finally {
    observer.disconnect();
  }
});

it('S14: exposes one heading of the requested level and a named leading button across collapse', async () => {
  const { scroller } = mountScrollBar('size="lg" scroll-behavior="collapse" heading-level="3"');
  await expect.element(heading()).toBeVisible();
  const title = heading().element();
  scroller.scrollTop = 120;
  await expect
    .poll(
      () => Math.abs(title.getBoundingClientRect().top - scroller.getBoundingClientRect().top) < 56,
    )
    .toBe(true);
  expect(heading().elements()).toEqual([title]);
  expect(title.localName).toBe('h3');
  await expect.element(page.getByRole('button', { name: 'Back' })).toBeVisible();
});

it('S15: paints the themed app-bar fill, image, backdrop and heading family', async () => {
  fixture.innerHTML = screen();
  const host = required(fixture.querySelector<HTMLElement>('ki-top-nav'));
  host.style.setProperty('--ki-app-bar-bg', 'rgb(245, 241, 236)');
  host.style.setProperty('--ki-app-bar-bg-image', 'linear-gradient(transparent, white)');
  host.style.setProperty('--ki-app-bar-backdrop-filter', 'blur(3px)');
  host.setAttribute('data-ki-theme', 'onmars');
  host.style.setProperty('--ki-typography-family-heading', 'serif');
  await expect.element(heading()).toBeVisible();
  const surface = getComputedStyle(part(host, 'bar'));
  expect(surface.backgroundColor).toBe('rgb(245, 241, 236)');
  expect(surface.backgroundImage).toContain('linear-gradient');
  expect(surface.backdropFilter).toBe('blur(3px)');
  expect(getComputedStyle(heading().element()).fontFamily).toBe('serif');
});

it('S16: lays out the brand and trailing actions in RTL', async () => {
  fixture.dir = 'rtl';
  wideHeader();
  const brandLink = page.getByRole('link', { name: 'Kimen' });
  await expect.element(brandLink).toBeVisible();
  expect(brandLink.element().getBoundingClientRect().left).toBeGreaterThan(
    page.getByRole('link', { name: 'Overview' }).element().getBoundingClientRect().left,
  );
  expect(
    page.getByRole('button', { name: 'Notifications, 3 unread' }).element().getBoundingClientRect()
      .right,
  ).toBeLessThan(
    page.getByRole('link', { name: 'Settings' }).element().getBoundingClientRect().left,
  );
});

it('S17: keeps a drawn current-page indicator in forced colors', async (test) => {
  const witness = document.createElement('span');
  witness.style.backgroundColor = 'rgb(1, 2, 3)';
  fixture.append(witness);
  await media.emulateForcedColors('active');
  try {
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const applied =
      matchMedia('(forced-colors: active)').matches &&
      getComputedStyle(witness).backgroundColor !== 'rgb(1, 2, 3)';
    if (navigator.userAgent.includes('Chrome/')) expect(applied).toBe(true);
    else if (!applied) markBrowserNotApplicable(test, 'forced-palette');
    const host = wideHeader();
    await expect.element(page.getByRole('link', { name: 'Projects' })).toBeVisible();
    const indicator = getComputedStyle(required(host.querySelector('[aria-current="page"]')));
    expect(indicator.borderBlockEndStyle).toBe('solid');
    expect(indicator.borderBlockEndColor).not.toBe(
      getComputedStyle(part(host, 'bar')).backgroundColor,
    );
    expect(Number.parseFloat(indicator.borderBlockEndWidth)).toBeGreaterThanOrEqual(2);
  } finally {
    await media.emulateForcedColors(null);
  }
});

it('S18: changes to the compact height with no transition under reduced motion', async () => {
  await media.emulateReducedMotion('reduce');
  try {
    const { scroller, bar } = mountScrollBar('size="lg" scroll-behavior="collapse"');
    await expect.element(heading()).toBeVisible();
    const surface = part(bar, 'bar');
    const target = appBarHeight(scroller);
    scroller.scrollTop = 160;
    await expect
      .poll(() => Math.abs(surface.getBoundingClientRect().height - target) <= 0.5)
      .toBe(true);
    expect(surface.getAnimations()).toHaveLength(0);
    expect(getComputedStyle(surface).transitionDuration).toBe('0s');
  } finally {
    await media.emulateReducedMotion(null);
  }
});

// Integrator feedback 0.1.3, item 5: a header can keep its links in the bar.
// Five links beside a brand and an action cannot share one line at 375px.
function wrappingHeader(): HTMLElement {
  return mountHeader('collapse-at="none"');
}

const primaryLinks = () =>
  page.getByRole('link', { name: /^(Overview|Projects|Reports|Teams|Settings)$/ });

it('S20: with collapse-at none, wraps the links inside the bar at 375px with no menu button', async () => {
  await page.viewport(375, 700);
  const host = wrappingHeader();
  await expect.element(page.getByRole('link', { name: 'Settings' })).toBeVisible();
  await expect.element(primaryLinks()).toHaveLength(5);
  await expect.element(navigation()).not.toBeInTheDocument();

  const bar = part(host, 'bar').getBoundingClientRect();
  const boxes = primaryLinks()
    .elements()
    .map((link) => link.getBoundingClientRect());
  expect(new Set(boxes.map((box) => Math.round(box.top))).size).toBeGreaterThan(1);
  for (const box of boxes) {
    expect(box.width).toBeGreaterThan(0);
    expect(box.left).toBeGreaterThanOrEqual(bar.left);
    expect(box.right).toBeLessThanOrEqual(bar.right);
    expect(box.bottom).toBeLessThanOrEqual(bar.bottom);
  }
  const root = required(document.scrollingElement);
  expect(root.scrollWidth).toBe(root.clientWidth);

  host.removeAttribute('collapse-at');
  await expect.element(navigation()).toBeVisible();
  host.setAttribute('collapse-at', 'None');
  await expect.element(navigation()).not.toBeInTheDocument();
  await expect.element(primaryLinks()).toHaveLength(5);
});

it('S21: Tab moves from the brand through the wrapped links in DOM order to the actions', async () => {
  await page.viewport(375, 700);
  const host = wrappingHeader();
  await expect.element(page.getByRole('link', { name: 'Settings' })).toBeVisible();
  const tops = primaryLinks()
    .elements()
    .map((link) => Math.round(link.getBoundingClientRect().top));
  expect(new Set(tops).size).toBeGreaterThan(1);

  required(host.querySelector<HTMLAnchorElement>('a[slot="brand"]')).focus();
  const visited: (string | undefined)[] = [];
  for (let step = 0; step < 6; step += 1) {
    await userEvent.tab();
    visited.push(document.activeElement?.textContent.trim());
  }
  expect(visited.slice(0, 5)).toEqual(['Overview', 'Projects', 'Reports', 'Teams', 'Settings']);
  expect(document.activeElement?.getAttribute('label')).toBe('Notifications, 3 unread');
});

it('S22: exposes no disclosure, the named landmark and the current page with collapse-at none', async () => {
  await page.viewport(375, 700);
  const host = wrappingHeader();
  const nav = page.getByRole('navigation', { name: 'Main' });
  await expect.element(nav).toHaveLength(1);
  await expect.element(navigation()).not.toBeInTheDocument();
  expect(host.shadowRoot?.querySelector('button, [role="menu"], [aria-expanded]')).toBeNull();
  await expect.element(page.getByRole('menuitem')).not.toBeInTheDocument();
  const current = page.getByRole('link', { name: 'Projects' });
  await expect.element(current).toHaveAttribute('aria-current', 'page');
  for (const link of primaryLinks().elements()) {
    expect(link.assignedSlot?.closest('nav')).toBe(nav.element());
  }
  await expectAccessible(fixture);
});

const integratorContent = `
  <a slot="brand" href="#home" style="font-size: 15px">
    <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
      <circle cx="14" cy="14" r="12" fill="currentColor" />
    </svg>
    <span>Gate-Driven Development</span>
  </a>
  <a href="#docs" aria-current="page">Documentación</a>
  <a href="#manifesto">Manifiesto</a>
  <a href="#english">English</a>
  ${notifications}`;

function integratorHeader(collapseAt = 'none', width = '100vw'): HTMLElement {
  return mountHeader(
    `collapse-at="${collapseAt}" style="inline-size: ${width}; --ki-top-nav-padding-inline: 0px"`,
    integratorContent,
  );
}

const integratorLinks = () =>
  page.getByRole('link', { name: /^(Documentación|Manifiesto|English)$/ });

async function expectLinksBelowActions(host: HTMLElement): Promise<void> {
  await expect
    .poll(
      () =>
        part(host, 'navigation').getBoundingClientRect().top -
        part(host, 'actions').getBoundingClientRect().bottom,
    )
    .toBeGreaterThanOrEqual(0);
}

it('S23: at 375px keeps the SVG brand and icon action above a full-width links row', async () => {
  await page.viewport(375, 700);
  const host = integratorHeader();
  await expect.element(integratorLinks()).toHaveLength(3);
  await expect.element(page.getByRole('button', { name: 'Notifications, 3 unread' })).toBeVisible();
  await expectLinksBelowActions(host);

  const bar = part(host, 'bar').getBoundingClientRect();
  const brandBox = part(host, 'brand').getBoundingClientRect();
  const actionBox = part(host, 'actions').getBoundingClientRect();
  const nav = page.getByRole('navigation', { name: 'Main' });
  const navBox = nav.element().getBoundingClientRect();
  expect(bar.width).toBe(375);
  expect(navBox.top).toBeGreaterThanOrEqual(brandBox.bottom);
  expect(actionBox.top).toBeLessThan(brandBox.bottom);
  expect(actionBox.bottom).toBeGreaterThan(brandBox.top);
  expect(navBox.left).toBe(bar.left);
  expect(navBox.right).toBe(bar.right);

  const destinations = integratorLinks().elements();
  await expect
    .element(page.getByRole('link', { name: 'Documentación' }))
    .toHaveAttribute('aria-current', 'page');
  expect(destinations.every((link) => link.assignedSlot?.closest('nav') === nav.element())).toBe(
    true,
  );
  required(host.querySelector<HTMLAnchorElement>('[slot="brand"]')).focus();
  for (const link of destinations) {
    await userEvent.tab();
    expect(document.activeElement).toBe(link);
  }
  await userEvent.tab();
  expect(document.activeElement).toBe(host.querySelector('[slot="actions"]'));
  await expectAccessible(fixture);
});

it.each([375, 260, 110])(
  'S24: at %dpx all link text stays inside the bar and away from the action',
  async (width) => {
    const host = integratorHeader('none', `${String(width)}px`);
    await expect.element(integratorLinks()).toHaveLength(3);
    await expect
      .element(page.getByRole('button', { name: 'Notifications, 3 unread' }))
      .toBeVisible();
    await expectLinksBelowActions(host);

    const bar = part(host, 'bar').getBoundingClientRect();
    const action = part(host, 'actions').getBoundingClientRect();
    const brandBox = part(host, 'brand').getBoundingClientRect();
    expect(action.right).toBe(bar.right);
    expect(action.top).toBeLessThan(brandBox.bottom);
    expect(bar.height).toBeGreaterThan(action.height);
    const range = document.createRange();
    for (const link of integratorLinks().elements()) {
      const box = link.getBoundingClientRect();
      expect(box.top).toBeGreaterThanOrEqual(action.bottom);
      expect(box.bottom).toBeLessThanOrEqual(bar.bottom);
      range.selectNodeContents(link);
      for (const rect of range.getClientRects()) {
        expect(rect.left).toBeGreaterThanOrEqual(Math.max(bar.left, box.left));
        expect(rect.right).toBeLessThanOrEqual(Math.min(bar.right, box.right));
      }
    }
    expect(host.scrollWidth).toBe(host.clientWidth);
  },
);

// Decimal digits for edges that must meet exactly. Firefox stores a DOMRect's
// x and width in single precision, so the right edge of a box laid flush
// against another reads up to 2^-16 px off its neighbour's left edge. Three
// digits stay far finer than any engine's layout unit (1/60 px in Gecko,
// 1/64 px in Blink and WebKit): a real one-unit offset still fails.
const edgeDigits = 3;

function textBounds(element: Element): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(element);
  return range.getBoundingClientRect();
}

// A text range can report fractional glyph advances beyond layout precision in WebKit.
function contentInlineEnd(element: Element): number {
  const box = element.getBoundingClientRect();
  const style = getComputedStyle(element);
  return (
    box.right - Number.parseFloat(style.paddingRight) - Number.parseFloat(style.borderRightWidth)
  );
}

function inlineGeometry(host: HTMLElement) {
  const bar = part(host, 'bar').getBoundingClientRect();
  return [...host.children].map((child) => {
    const { x, y, width, height } = child.getBoundingClientRect();
    return [x - bar.x, y - bar.y, width, height];
  });
}

it('S25: when everything fits the brand, links and action match the wide breakpoint header', async () => {
  const host = integratorHeader('1px', '48rem');
  await expect.element(integratorLinks()).toHaveLength(3);
  await expect.element(page.getByRole('button', { name: 'Notifications, 3 unread' })).toBeVisible();
  const singleRow = inlineGeometry(host);

  host.setAttribute('collapse-at', 'none');
  await expect.poll(() => inlineGeometry(host)).toEqual(singleRow);

  host.style.inlineSize = '375px';
  await expectLinksBelowActions(host);

  host.style.inlineSize = '48rem';
  await expect.poll(() => inlineGeometry(host)).toEqual(singleRow);
});

it.each(['1px', 'none'])(
  'S26: links-gap alone sets the visible space between inline links with collapse-at %s',
  async (collapseAt) => {
    await media.emulateReducedMotion('reduce');
    try {
      const host = integratorHeader(collapseAt, '48rem');
      await expect.element(integratorLinks()).toHaveLength(3);
      const gap = () => {
        const [first, second] = integratorLinks().elements();
        return (
          required(second).getBoundingClientRect().left -
          required(first).getBoundingClientRect().right
        );
      };
      expect(gap()).toBeCloseTo(0, edgeDigits);
      host.style.setProperty('--ki-top-nav-links-gap', '16px');
      await expect.poll(gap).toBeCloseTo(16, edgeDigits);
    } finally {
      await media.emulateReducedMotion(null);
    }
  },
);

it('S26: increasing only the links gap can move the links to their own row', async () => {
  await media.emulateReducedMotion('reduce');
  try {
    const host = integratorHeader('none', '48rem');
    await expect.element(integratorLinks()).toHaveLength(3);
    const singleRow = inlineGeometry(host);

    host.style.setProperty('--ki-top-nav-links-gap', '12rem');
    await expectLinksBelowActions(host);

    host.style.removeProperty('--ki-top-nav-links-gap');
    await expect.poll(() => inlineGeometry(host)).toEqual(singleRow);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it.each([
  ['1px', '48rem'],
  ['none', '48rem'],
  ['none', '375px'],
])(
  'S27: links-justify alone moves inline links to the trailing edge with collapse-at %s at %s',
  async (collapseAt, width) => {
    await media.emulateReducedMotion('reduce');
    try {
      const wrapped = width === '375px';
      const host = integratorHeader(collapseAt, width);
      if (wrapped) host.style.removeProperty('--ki-top-nav-padding-inline');
      const last = page.getByRole('link', { name: 'English' });
      await expect.element(last).toBeVisible();
      await expect
        .element(page.getByRole('button', { name: 'Notifications, 3 unread' }))
        .toBeVisible();
      if (wrapped) await expectLinksBelowActions(host);
      const trailingSpace = () =>
        part(host, 'navigation').getBoundingClientRect().right -
        (wrapped ? contentInlineEnd(last.element()) : last.element().getBoundingClientRect().right);
      expect(trailingSpace()).toBeGreaterThan(0);

      host.style.setProperty('--ki-top-nav-links-justify', 'flex-end');
      await expect.poll(trailingSpace).toBeCloseTo(0, edgeDigits);
      const nav = part(host, 'navigation').getBoundingClientRect();
      const action = part(host, 'actions').getBoundingClientRect();
      if (wrapped) {
        expect(nav.right).toBeCloseTo(action.right, edgeDigits);
        expect(nav.top).toBeGreaterThanOrEqual(action.bottom);
      } else {
        expect(nav.right).toBeLessThan(action.left);
        expect(nav.bottom).toBeGreaterThan(action.top);
      }
    } finally {
      await media.emulateReducedMotion(null);
    }
  },
);

it.each(['onmars', 'material3'])(
  'S40: leaves a themeable 8px below wrapped links in %s',
  async (theme) => {
    try {
      await media.emulateReducedMotion('reduce');
      const host = mountHeader(
        `data-ki-theme="${theme}" collapse-at="none" style="inline-size: 375px"`,
        integratorContent,
      );
      await expect.element(integratorLinks()).toHaveLength(3);
      await expectLinksBelowActions(host);
      const clearance = () =>
        part(host, 'bar').getBoundingClientRect().bottom -
        Number.parseFloat(
          getComputedStyle(required(host.shadowRoot?.querySelector('.bar'))).borderBlockEndWidth,
        ) -
        Math.max(
          ...integratorLinks()
            .elements()
            .map((link) => link.getBoundingClientRect().bottom),
        );

      await expect.poll(clearance).toBeCloseTo(8, edgeDigits);
      host.style.setProperty('--ki-top-nav-wrap-padding-block-end', '16px');
      await expect.poll(clearance).toBeCloseTo(16, edgeDigits);
      host.style.inlineSize = '48rem';
      await expect.poll(clearance).toBeCloseTo(0, edgeDigits);
    } finally {
      await media.emulateReducedMotion(null);
    }
  },
);

it.each(['onmars', 'material3'])(
  'S41: aligns the brand and first wrapped link text in %s',
  async (theme) => {
    const host = mountHeader(
      `data-ki-theme="${theme}" collapse-at="none" style="inline-size: 375px"`,
      integratorContent,
    );
    const first = page.getByRole('link', { name: 'Documentación' });
    const brandLink = page.getByRole('link', { name: 'Gate-Driven Development' });
    await expect.element(first).toBeVisible();
    await expect.element(brandLink).toBeVisible();
    await expectLinksBelowActions(host);

    expect(textBounds(first.element()).left).toBeCloseTo(
      brandLink.element().getBoundingClientRect().left,
      edgeDigits,
    );
  },
);

it.each(['onmars', 'material3'])(
  'S42: centers a linked logo and name in the %s bar',
  async (theme) => {
    const host = mountHeader(
      `data-ki-theme="${theme}" collapse-at="1px" style="inline-size: 48rem; font: 16px/1.5 sans-serif"`,
      `<a slot="brand" href="#home" style="display: inline-flex; align-items: center">
        <svg width="28" height="28" viewBox="0 0 28 28" aria-hidden="true">
          <circle cx="14" cy="14" r="12" fill="currentColor" />
        </svg>
        <span>Kimen</span>
      </a>${links}${notifications}`,
    );
    const brandLink = page.getByRole('link', { name: 'Kimen' });
    await expect.element(brandLink).toBeVisible();

    const bar = part(host, 'bar').getBoundingClientRect();
    const box = brandLink.element().getBoundingClientRect();
    expect(Math.abs((box.top + box.bottom - bar.top - bar.bottom) / 2)).toBeLessThanOrEqual(0.5);
  },
);

it('S28 the app bar paints its subtitle background before and after scrolling', async () => {
  const { scroller, bar } = mountScrollBar('scroll-behavior="collapse" size="lg"');
  await expect.element(heading()).toBeVisible();
  try {
    await media.emulateReducedMotion('reduce');
    bar.style.setProperty('--ki-app-bar-subtitle-bg', 'rgb(210, 235, 250)');
    bar.style.setProperty('--ki-app-bar-scrolled-subtitle-bg', 'rgb(220, 240, 230)');
    const subtitle = part(bar, 'subtitle');
    expect(getComputedStyle(subtitle).backgroundColor).toBe('rgb(210, 235, 250)');
    scroller.scrollTop = 120;
    await expect.poll(() => getComputedStyle(subtitle).backgroundColor).toBe('rgb(220, 240, 230)');
  } finally {
    await media.emulateReducedMotion(null);
  }
});

async function extraLargeButtonHeight(): Promise<number> {
  const reference = document.createElement('ki-button');
  reference.setAttribute('size', 'xl');
  reference.textContent = 'Reference';
  fixture.append(reference);
  const button = page.getByRole('button', { name: 'Reference' });
  await expect.element(button).toBeVisible();
  return button.element().getBoundingClientRect().height;
}

it.each(['header', 'app-bar'])(
  'S33 matches the extra-large button height in %s mode',
  async (variant) => {
    const bar = mountHeader(`variant="${variant}" title="Release notes"`, '');
    const buttonHeight = await extraLargeButtonHeight();
    await expect
      .poll(() => part(bar, 'bar').getBoundingClientRect().height)
      .toBeCloseTo(buttonHeight);
  },
);

it.each([
  ['lg', ''],
  ['lg', 'Version 2.4'],
  ['xl', ''],
  ['xl', 'Version 2.4'],
])('S34 fits the title content in a %s app bar with subtitle "%s"', async (size, subtitle) => {
  await media.emulateReducedMotion('reduce');
  try {
    const bar = mountHeader(
      `variant="app-bar" size="${size}" title="Release notes" subtitle="${subtitle}"`,
      '',
    );
    const buttonHeight = await extraLargeButtonHeight();
    const inset = document.createElement('div');
    inset.style.blockSize = 'var(--ki-layout-spacing-xl)';
    fixture.append(inset);
    const gap = inset.getBoundingClientRect().height;
    await expect.element(heading()).toBeVisible();
    const titleBox = heading().element().getBoundingClientRect();
    const subtitleHeight = subtitle ? part(bar, 'subtitle').getBoundingClientRect().height : 0;
    const barBox = part(bar, 'bar').getBoundingClientRect();

    expect(titleBox.top - barBox.top).toBeCloseTo(buttonHeight + gap);
    const border = Number.parseFloat(getComputedStyle(part(bar, 'bar')).borderBlockEndWidth);
    expect(barBox.height - border).toBeCloseTo(
      buttonHeight + titleBox.height + subtitleHeight + 2 * gap,
    );
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it.each([
  ['lg', 7],
  ['xl', 9.5],
])('S34 retains the Material 3 %s height with a title only', async (size, heightInRem) => {
  const bar = mountHeader(
    `data-ki-theme="material3" variant="app-bar" size="${size}" title="Release notes"`,
    '',
  );
  await expect.element(heading()).toBeVisible();
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize);
  expect(part(bar, 'bar').getBoundingClientRect().height).toBeCloseTo(heightInRem * rem);
});

it.each(['lg', 'xl'])('S34 grows the %s app bar for a longer subtitle at 320px', async (size) => {
  const bar = mountHeader(
    `variant="app-bar" size="${size}" title="Release notes" subtitle="Version 2.4" style="inline-size: 320px"`,
    '<button slot="leading">Back</button><button slot="actions">Share</button>',
  );
  await expect.element(heading()).toBeVisible();
  const surface = part(bar, 'bar');
  const subtitle = part(bar, 'subtitle');
  const initialHeight = surface.getBoundingClientRect().height;
  bar.setAttribute('subtitle', 'Version 2.4 · Workspace permissions and notification preferences');
  await expect.poll(() => surface.getBoundingClientRect().height).toBeGreaterThan(initialHeight);
  expect(subtitle.scrollWidth).toBe(subtitle.clientWidth);
  expect(subtitle.getBoundingClientRect().height).toBeGreaterThan(
    Number.parseFloat(getComputedStyle(subtitle).lineHeight),
  );
  expect(subtitle.getBoundingClientRect().bottom).toBeLessThan(
    surface.getBoundingClientRect().bottom,
  );
});

it('S35 reserves the wrapped title rows when a narrow app bar collapses', async () => {
  const { scroller, bar } = mountScrollBar('size="lg" scroll-behavior="collapse"');
  bar.style.inlineSize = '320px';
  bar.setAttribute('subtitle', 'Workspace permissions and notification preferences for your team');
  await expect.element(heading()).toBeVisible();
  const surface = part(bar, 'bar');
  const subtitle = part(bar, 'subtitle');
  const collapsedHeight = await extraLargeButtonHeight();
  await expect
    .poll(() => subtitle.getBoundingClientRect().height)
    .toBeGreaterThan(Number.parseFloat(getComputedStyle(subtitle).lineHeight));
  await expect.poll(() => subtitle.scrollWidth).toBe(subtitle.clientWidth);
  await expect
    .poll(() => surface.getBoundingClientRect().bottom - subtitle.getBoundingClientRect().bottom)
    .toBeGreaterThan(0);
  const expandedHeight = surface.getBoundingClientRect().height;
  expect(expandedHeight).toBeGreaterThan(collapsedHeight);

  scroller.scrollTop = expandedHeight + 20;
  await expect.poll(() => surface.getBoundingClientRect().height).toBeCloseTo(collapsedHeight);
  expect(bar.getBoundingClientRect().height).toBeCloseTo(expandedHeight);
  scroller.scrollTop = 0;
  await expect.poll(() => surface.getBoundingClientRect().height).toBeCloseTo(expandedHeight);
});

it('S35 animates the onmars app bar to the extra-large button height on scroll', async () => {
  await media.emulateReducedMotion('no-preference');
  try {
    const { scroller, bar } = mountScrollBar('size="xl" scroll-behavior="collapse"');
    const buttonHeight = await extraLargeButtonHeight();
    await expect.element(heading()).toBeVisible();
    const surface = part(bar, 'bar');
    const expanded = surface.getBoundingClientRect().height;
    expect(expanded).toBeGreaterThan(buttonHeight);
    const resize = vi.fn();
    surface.addEventListener('transitionend', (event) => {
      if (event.target === surface && ['block-size', 'height'].includes(event.propertyName)) {
        resize();
      }
    });
    scroller.scrollTop = 160;

    await expect.poll(() => surface.getBoundingClientRect().height).toBeCloseTo(buttonHeight);
    await expect.poll(() => resize.mock.calls.length).toBe(1);
    scroller.scrollTop = 0;
    await expect.poll(() => surface.getBoundingClientRect().height).toBeCloseTo(expanded);
    await expect.poll(() => resize.mock.calls.length).toBe(2);
  } finally {
    await media.emulateReducedMotion(null);
  }
});

async function referenceControl(markup: string, name: string): Promise<HTMLElement> {
  fixture.insertAdjacentHTML('beforeend', markup);
  const control = page.getByRole('button', { name, exact: true });
  await expect.element(control).toBeVisible();
  return control.element() as HTMLElement;
}

it.each([
  { variant: 'header', trigger: 'Open navigation' },
  { variant: 'app-bar', trigger: 'More actions' },
])(
  'S37 sizes the small onmars $variant to the large button with a medium trigger',
  async ({ variant, trigger }) => {
    const bar =
      variant === 'header'
        ? mountHeader('size="sm" style="inline-size: 21rem"')
        : mountHeader(
            'variant="app-bar" size="sm" title="Release notes"',
            `<button type="button" slot="leading" tabindex="0">Back</button>${actions}`,
          );
    const large = await referenceControl(
      '<ki-button size="lg">Large reference</ki-button>',
      'Large reference',
    );
    const medium = await referenceControl(
      '<ki-icon-button size="md" label="Medium reference"></ki-icon-button>',
      'Medium reference',
    );
    const control = page.getByRole('button', { name: trigger, exact: true });
    await expect.element(control).toBeVisible();

    await expect
      .poll(() => part(bar, 'bar').getBoundingClientRect().height)
      .toBeCloseTo(large.getBoundingClientRect().height);
    const box = control.element().getBoundingClientRect();
    const reference = medium.getBoundingClientRect();
    expect(box.width).toBeCloseTo(reference.width);
    expect(box.height).toBeCloseTo(reference.height);
    expect(getComputedStyle(control.element()).borderStartStartRadius).toBe(
      getComputedStyle(medium).borderStartStartRadius,
    );
  },
);

type TitleType = Pick<CSSStyleDeclaration, 'fontFamily' | 'fontSize' | 'lineHeight'>;

function titleType(element: Element): TitleType {
  const { fontFamily, fontSize, lineHeight } = getComputedStyle(element);
  return { fontFamily, fontSize, lineHeight };
}

// The type a heading step resolves to where the bar inherits its tokens.
function headingStep(scope: HTMLElement, step: string, family: string): TitleType {
  const probe = document.createElement('span');
  probe.style.fontFamily = `var(--ki-typography-family-${family})`;
  probe.style.fontSize = `var(--ki-typography-size-${step})`;
  probe.style.lineHeight = `var(--ki-typography-line-height-${step})`;
  scope.append(probe);
  const type = titleType(probe);
  probe.remove();
  return type;
}

it('S38 sets the onmars extra-large heading one heading step above the large heading', async () => {
  await media.emulateReducedMotion('reduce');
  try {
    mountHeader('variant="app-bar" size="lg" title="Release notes"', '');
    await expect.element(heading()).toBeVisible();
    expect(titleType(heading().element())).toEqual(headingStep(fixture, 'heading-2', 'heading'));

    const bar = mountHeader('variant="app-bar" size="xl" title="Release notes"', '');
    await expect.element(heading()).toBeVisible();
    const display = headingStep(fixture, 'heading-3', 'display');
    expect(titleType(heading().element())).toEqual(display);
    const row = await extraLargeButtonHeight();
    const inset = document.createElement('div');
    inset.style.blockSize = 'var(--ki-layout-spacing-xl)';
    fixture.append(inset);
    const gap = inset.getBoundingClientRect().height;
    const box = part(bar, 'bar');
    const divider = Number.parseFloat(getComputedStyle(box).borderBlockEndWidth);
    expect(box.getBoundingClientRect().height - divider).toBeCloseTo(
      row + Number.parseFloat(display.lineHeight) + 2 * gap,
    );
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it('S38 keeps the Material 3 extra-large heading on the large heading type', async () => {
  mountHeader('data-ki-theme="material3" variant="app-bar" size="lg" title="Release notes"', '');
  await expect.element(heading()).toBeVisible();
  const large = titleType(heading().element());
  mountHeader('data-ki-theme="material3" variant="app-bar" size="xl" title="Release notes"', '');
  await expect.element(heading()).toBeVisible();
  expect(titleType(heading().element())).toEqual(large);
});

it.each(['ltr', 'rtl'])('S43 wraps a long app-bar title at 320px in %s', async (direction) => {
  mountHeader(
    `variant="app-bar" title="Manage workspace notifications" dir="${direction}" style="inline-size:320px"`,
    '<button slot="leading">Back</button><button slot="actions">Share</button>',
  );
  const heading = page.getByRole('heading', { name: 'Manage workspace notifications' });
  await expect.element(heading).toBeVisible();
  const node = heading.element();
  expect(node.scrollWidth).toBe(node.clientWidth);
  expect(node.getBoundingClientRect().height).toBeGreaterThan(
    Number.parseFloat(getComputedStyle(node).lineHeight),
  );
});

it('S44 draws the header surface and a complete trigger ring', async () => {
  const host = narrowHeader();
  const trigger = page.getByRole('button', { name: 'Open navigation' });
  await expect.element(trigger).toBeVisible();
  await userEvent.tab();
  await userEvent.tab();
  const bar = required(host.shadowRoot?.querySelector('.bar'));
  expect(getComputedStyle(bar).borderBlockEndWidth).toBe('1px');
  expect(getComputedStyle(bar).borderBlockStartWidth).toBe('0px');
  expect(getComputedStyle(bar).borderStartStartRadius).toBe('0px');
  await settleAnimations();
  expectFocusRing(trigger.element());
});

it('S44 keeps the wide brand and navigation links on the standalone focus ring', async () => {
  const host = mountHeader('collapse-at="none" style="inline-size: 64rem"');
  const links = [...host.querySelectorAll<HTMLAnchorElement>('a[href]')];
  expect(links.length).toBeGreaterThan(1);
  await userEvent.tab();
  for (const link of links) {
    link.focus();
    await settleAnimations();
    expectFocusRing(link);
  }
});

it.each([
  ['resting', ''],
  ['sticky', 'sticky'],
])(
  'S45 removes the %s divider when the app sets both divider widths to zero',
  async (_, sticky) => {
    const host = mountHeader(sticky);
    await expect.poll(() => host.shadowRoot?.querySelector('.bar')).toBeTruthy();
    const bar = required(host.shadowRoot?.querySelector<HTMLElement>('.bar'));
    expect(getComputedStyle(bar).borderBlockEndWidth).toBe('1px');
    host.style.setProperty('--ki-top-nav-divider-width', '0px');
    host.style.setProperty('--ki-top-nav-sticky-divider-width', '0px');
    await expect.poll(() => getComputedStyle(bar).borderBlockEndWidth).toBe('0px');
  },
);
