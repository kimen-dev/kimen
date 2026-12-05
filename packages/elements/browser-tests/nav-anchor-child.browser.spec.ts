import { markBrowserNotApplicable } from './suite-applicability';
// @spec:096-ki-breadcrumb
// @spec:106-ki-sidebar
// @spec:107-interactive-list
// @spec:119-ki-mobile-nav
// @spec:122-ki-tree
import onmarsCss from '@kimen/tokens/css?raw';
import baseCss from '@kimen/tokens/css/base?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';
import { defineCustomElement as defineBreadcrumb } from '../dist/components/ki-breadcrumb.js';
import { defineCustomElement as defineBreadcrumbItem } from '../dist/components/ki-breadcrumb-item.js';
import { defineCustomElement as defineList } from '../dist/components/ki-list.js';
import { defineCustomElement as defineListItem } from '../dist/components/ki-list-item.js';
import { defineCustomElement as defineMobileNav } from '../dist/components/ki-mobile-nav.js';
import { defineCustomElement as defineMobileNavItem } from '../dist/components/ki-mobile-nav-item.js';
import { defineCustomElement as defineSidebar } from '../dist/components/ki-sidebar.js';
import { defineCustomElement as defineSidebarItem } from '../dist/components/ki-sidebar-item.js';
import { defineCustomElement as defineTree } from '../dist/components/ki-tree.js';
import { defineCustomElement as defineTreeItem } from '../dist/components/ki-tree-item.js';
import '../icons/house.js';
import { expectAccessible, parkPointer, userAgentControls } from './axe';

interface Row {
  tag: string;
  part: string;
  markup: (row: string) => string;
  current?: boolean;
}

const rows = {
  breadcrumb: {
    tag: 'ki-breadcrumb-item',
    part: 'link',
    markup: (row) =>
      `<ki-breadcrumb label="Path">${row}<ki-breadcrumb-item>Details</ki-breadcrumb-item></ki-breadcrumb>`,
  },
  sidebar: {
    tag: 'ki-sidebar-item',
    part: 'item',
    markup: (row) => `<ki-sidebar label="Sections">${row}</ki-sidebar>`,
    current: true,
  },
  mobile: {
    tag: 'ki-mobile-nav-item',
    part: 'link',
    markup: (row) => `
      <div style="transform:translate(0);min-block-size:7rem">
        <ki-mobile-nav label="Sections">${row}</ki-mobile-nav>
      </div>`,
    current: true,
  },
  list: {
    tag: 'ki-list-item',
    part: 'item',
    markup: (row) => `<ki-list label="Sections">${row}</ki-list>`,
  },
  tree: {
    tag: 'ki-tree-item',
    part: 'row',
    markup: (row) => `<ki-tree label="Sections" selection="none">${row}</ki-tree>`,
  },
} satisfies Record<string, Row>;

let fixture: HTMLElement;
const style = document.createElement('style');
const preferences = commands as unknown as {
  ariaSnapshot(selector: string): Promise<string>;
  emulateColorScheme(mode: 'dark' | 'light' | null): Promise<void>;
  emulateContrast(mode: 'more' | null): Promise<boolean>;
  emulateForcedColors(mode: 'active' | null): Promise<void>;
  emulateReducedMotion(mode: 'reduce' | null): Promise<void>;
  setMousePressed(selector: string | null): Promise<void>;
};

beforeAll(() => {
  defineBreadcrumb();
  defineBreadcrumbItem();
  defineList();
  defineListItem();
  defineMobileNav();
  defineMobileNavItem();
  defineSidebar();
  defineSidebarItem();
  defineTree();
  defineTreeItem();
  style.textContent = onmarsCss + material3Css + baseCss;
  document.head.append(style);
  fixture = document.createElement('main');
  fixture.id = 'nav-fixture';
  fixture.style.backgroundColor = 'var(--ki-surface-base)';
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('data-ki-theme');
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  style.remove();
});

function rowMarkup(row: Row, content: string, current = false): string {
  const icon = ['ki-mobile-nav-item', 'ki-sidebar-item'].includes(row.tag)
    ? 'icon-name="house"'
    : '';
  return row.markup(
    `<${row.tag} href="#attribute" ${icon} ${current ? 'current' : ''}>${content}</${row.tag}>`,
  );
}

function mount(row: Row, content: string, current = false): HTMLElement {
  fixture.innerHTML = `<button>Before</button>${rowMarkup(row, content, current)}<button>After</button>`;
  const item = fixture.querySelector<HTMLElement>(row.tag);
  if (!item) throw new Error(`Missing ${row.tag}`);
  return item;
}

function mountedAnchor(item: HTMLElement): HTMLAnchorElement {
  const anchor = item.querySelector('a');
  if (!anchor) throw new Error('Missing authored destination');
  return anchor;
}

async function componentPart(item: HTMLElement, part: string): Promise<HTMLElement> {
  const find = () => item.shadowRoot?.querySelector<HTMLElement>(`[part="${part}"]`);
  await expect.poll(find).toBeTruthy();
  const found = find();
  if (!found) throw new Error(`Missing ${item.localName} part "${part}"`);
  return found;
}

function interceptNavigation(): MouseEvent[] {
  const clicks: MouseEvent[] = [];
  fixture.addEventListener(
    'click',
    (event) => {
      clicks.push(event);
      event.preventDefault();
    },
    { once: true },
  );
  return clicks;
}

const native = '<a href="#native" target="_blank" rel="noopener">Destination</a>';
const marked = '<a href="#native" aria-current="page">Destination</a>';
const destination = () => page.getByRole('link', { name: 'Destination', exact: true });

async function verifyBeforeRegistration(row: Row): Promise<void> {
  const frame = document.createElement('iframe');
  frame.setAttribute('sandbox', 'allow-same-origin');
  frame.srcdoc = `<!doctype html><style>${onmarsCss}${baseCss}</style>${rowMarkup(row, native)}`;
  const loaded = new Promise<void>((resolve) => {
    frame.addEventListener(
      'load',
      () => {
        resolve();
      },
      { once: true },
    );
  });
  fixture.append(frame);
  try {
    await loaded;
    expect(frame.contentWindow?.customElements.get(row.tag)).toBeUndefined();
    const anchor = frame.contentDocument?.links[0];
    expect(anchor?.getAttribute('href')).toBe('#native');
    expect(anchor?.textContent).toBe('Destination');
    expect(anchor?.getBoundingClientRect().width).toBeGreaterThan(0);
  } finally {
    frame.remove();
  }
}

async function nativeDestination(row: Row): Promise<void> {
  await verifyBeforeRegistration(row);
  const item = mount(row, native);
  const anchor = mountedAnchor(item);
  await expect.element(destination()).toHaveAttribute('href', '#native');
  await expect.element(destination()).toBeVisible();
  expect(destination().element()).toBe(anchor);
  expect(document.links).toContain(anchor);
  expect(anchor.target).toBe('_blank');
  expect(anchor.rel).toBe('noopener');

  const clicks = interceptNavigation();
  await destination().click();
  expect(clicks).toHaveLength(1);
  expect(clicks[0]?.target).toBe(anchor);
  expect((clicks[0]?.target as HTMLAnchorElement).href).toBe(
    new URL('#native', document.baseURI).href,
  );

  anchor.removeAttribute('href');
  await expect.element(destination()).toHaveAttribute('href', '#attribute');
  anchor.href = '#native';
  await expect.element(destination()).toHaveAttribute('href', '#native');
  anchor.slot = 'other';
  item.append('Destination');
  await expect.element(destination()).toHaveAttribute('href', '#attribute');
  anchor.remove();
  await expect.element(destination()).toHaveAttribute('href', '#attribute');
}

it('S11 preserves the native breadcrumb destination', () => nativeDestination(rows.breadcrumb));
it('S17 preserves the native sidebar destination', () => nativeDestination(rows.sidebar));
it('S12 preserves the native mobile destination', () => nativeDestination(rows.mobile));
it('S19 preserves the native list destination and its navigation chevron', async () => {
  await nativeDestination(rows.list);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    const item = mount(rows.list, native);
    await expect.element(destination()).toHaveAttribute('href', '#native');
    const indicator = await componentPart(item, 'indicator');
    const chevron = indicator.querySelector<HTMLElement>('ki-icon');
    if (!chevron) throw new Error('Missing navigation chevron');
    expect((chevron as HTMLElement & { name?: string }).name).toBe('chevron-right');
    await expect.element(chevron).toBeVisible();
    expect(warn.mock.calls.flat().join(' ')).not.toContain(
      'ki-list-item supports one interactive element',
    );
  } finally {
    warn.mockRestore();
  }
});
it('S24 preserves the native tree destination', () => nativeDestination(rows.tree));

function makeTabbableInMacWebKit(control: HTMLElement): void {
  if (server.browser === 'webkit' && server.platform === 'darwin') control.tabIndex = 0;
}

async function tabThrough(row: Row): Promise<void> {
  const anchor = mountedAnchor(mount(row, native));
  await expect.element(destination()).toBeVisible();
  if (row !== rows.tree) expect(anchor.hasAttribute('tabindex')).toBe(false);
  makeTabbableInMacWebKit(anchor);
  const after = page.getByRole('button', { name: 'After' });
  makeTabbableInMacWebKit(after.element() as HTMLElement);
  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(anchor);
  await userEvent.tab();
  await expect.element(after).toHaveFocus();
}

it('S12 tabs once and opens native breadcrumb destinations in overflow', async () => {
  await tabThrough(rows.breadcrumb);
  fixture.innerHTML = `
    <ki-breadcrumb label="Path" max-items="4">
      <ki-breadcrumb-item href="#root">Root</ki-breadcrumb-item>
      <ki-breadcrumb-item><a href="#area">Area</a></ki-breadcrumb-item>
      <ki-breadcrumb-item><a href="#destination">Destination</a></ki-breadcrumb-item>
      <ki-breadcrumb-item href="#section">Section</ki-breadcrumb-item>
      <ki-breadcrumb-item>Details</ki-breadcrumb-item>
    </ki-breadcrumb>`;
  const trigger = page.getByRole('button', { name: 'Show 2 more levels' });
  await expect.element(trigger).toBeVisible();
  for (const anchor of fixture.querySelectorAll<HTMLAnchorElement>('ki-breadcrumb-item > a')) {
    makeTabbableInMacWebKit(anchor);
  }
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(page.getByRole('link', { name: 'Area' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(destination()).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  const breadcrumb = fixture.querySelector('ki-breadcrumb');
  await expect.poll(() => breadcrumb?.shadowRoot?.activeElement).toBe(trigger.element());
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('S18 tabs through the sidebar anchor once', () => tabThrough(rows.sidebar));
it('S18 follows the authored sidebar destination from the collapsed rail', async () => {
  const item = mount(rows.sidebar, native);
  const anchor = mountedAnchor(item);
  fixture.querySelector('ki-sidebar')?.setAttribute('collapsed', '');
  await expect.element(item).toHaveAttribute('data-rail');
  await expect.element(destination()).toHaveAttribute('href', '#native');
  makeTabbableInMacWebKit(anchor);
  const row = (await componentPart(item, 'item')).getBoundingClientRect();
  const icon = (await componentPart(item, 'start')).getBoundingClientRect();
  expect(icon.left + icon.width / 2).toBeCloseTo(row.left + row.width / 2);

  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(anchor);

  const clicks = interceptNavigation();
  await preferences.setMousePressed('#nav-fixture ki-sidebar-item [part="start"]');
  await preferences.setMousePressed(null);
  expect(clicks[0]?.target).toBe(anchor);
});

it('S13 tabs through the mobile anchor once', () => tabThrough(rows.mobile));
it('S20 tabs through the list anchor once and shows a row focus ring', async () => {
  await tabThrough(rows.list);
  const anchor = destination().element() as HTMLElement;
  const item = anchor.parentElement;
  if (!item) throw new Error('Missing list item');
  const surface = await componentPart(item, 'item');
  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(anchor);
  await expect.poll(() => getComputedStyle(surface).outlineStyle).toBe('solid');
  await userEvent.tab();
  await expect.poll(() => getComputedStyle(surface).outlineStyle).toBe('none');
});

it('S25 roves between the native anchor and a generated row with tree keys', async () => {
  await tabThrough(rows.tree);
  fixture.innerHTML = `
    <button>Before</button>
    <ki-tree label="Files">
      <ki-tree-item><a href="#guides">Guides</a>
        <ki-tree-item href="#setup">Setup</ki-tree-item>
      </ki-tree-item>
      <ki-tree-item><a href="#file">File</a></ki-tree-item>
    </ki-tree>
    <button>After</button>`;
  const guides = page.getByRole('link', { name: 'Guides' });
  const branch = page.getByRole('treeitem', { name: 'Guides' });
  const setup = page.getByRole('treeitem', { name: 'Setup' });
  const file = page.getByRole('link', { name: 'File' });
  const after = page.getByRole('button', { name: 'After' });
  makeTabbableInMacWebKit(after.element() as HTMLElement);
  await expect.element(guides).toHaveAttribute('tabindex', '0');
  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  await expect.element(guides).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(branch).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{ArrowRight}');
  const setupItem = fixture.querySelector('ki-tree-item[href="#setup"]');
  await expect.poll(() => setupItem?.shadowRoot?.activeElement).toBe(setup.element());
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(guides).toHaveFocus();
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(branch).toHaveAttribute('aria-expanded', 'false');
  await userEvent.keyboard(' ');
  await expect.element(branch).toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(file).toHaveFocus();
  await expect.element(guides).toHaveAttribute('tabindex', '-1');

  const clicks = interceptNavigation();
  await userEvent.keyboard('{Enter}');
  expect(clicks[0]?.target).toBe(file.element());
  await userEvent.tab();
  await expect.element(after).toHaveFocus();

  const anchor = file.element();
  anchor.remove();
  await expect.poll(() => anchor.getAttribute('tabindex')).toBeNull();
});

async function accessibleDestination(row: Row): Promise<void> {
  mount(row, marked);
  await expect.element(destination()).toHaveAttribute('aria-current', 'page');
  const snapshot = await preferences.ariaSnapshot('#nav-fixture');
  expect(snapshot).toContain('link "Destination"');
}

it('S13 exposes the authored breadcrumb name and current page', () =>
  accessibleDestination(rows.breadcrumb));
it('S19 exposes the authored sidebar name and current page', () =>
  accessibleDestination(rows.sidebar));
it('S14 exposes the authored mobile name and current page', () =>
  accessibleDestination(rows.mobile));
it('S21 exposes the authored list name and follows it from the supporting text', async () => {
  const item = mount(rows.list, `${marked}<span slot="secondary">Supporting text</span>`);
  const surface = await componentPart(item, 'item');
  await expect.element(destination()).toHaveAttribute('aria-current', 'page');
  const secondary = surface.querySelector<HTMLElement>('slot[name="secondary"]')?.parentElement;
  if (!secondary) throw new Error('Missing supporting line');
  // Keep the fade active through both mouse commands, even on a slow runner.
  secondary.style.animationFillMode = 'both';
  const fade = secondary.getAnimations()[0];
  if (!fade) throw new Error('Missing supporting line fade');
  fade.pause();
  fade.currentTime = 1;
  expect(Number(getComputedStyle(secondary).opacity)).toBeLessThan(1);
  const clicks = interceptNavigation();
  await preferences.setMousePressed('#nav-fixture [slot="secondary"]');
  await preferences.setMousePressed(null);
  expect(clicks[0]?.target).toBe(destination().element());
  expect(await preferences.ariaSnapshot('#nav-fixture')).toContain('link "Destination"');
});
it('S26 exposes the native link and the containing tree item state', async () => {
  await accessibleDestination(rows.tree);
  fixture.innerHTML = `
    <ki-tree label="Files">
      <ki-tree-item expanded selected><a href="#guides">Guides</a>
        <ki-tree-item>Setup</ki-tree-item>
      </ki-tree-item>
    </ki-tree>`;
  const branch = page.getByRole('treeitem', { name: 'Guides' });
  await expect.element(branch).toHaveAttribute('aria-selected', 'true');
  await expect.element(branch).toHaveAttribute('aria-expanded', 'true');
  const snapshot = await preferences.ariaSnapshot('#nav-fixture');
  expect(snapshot).toContain('treeitem "Guides"');
  expect(snapshot).toContain('link "Guides"');
});

it.each(['none', 'single'] as const)(
  'S24 follows the native tree link once from the decorative row icon in %s mode',
  async (selection) => {
    const item = mount(rows.tree, marked);
    fixture.querySelector('ki-tree')?.setAttribute('selection', selection);
    item.setAttribute('icon-name', 'house');
    await expect.element(destination()).toBeVisible();
    const clicks: EventTarget[] = [];
    const recordClick = (event: MouseEvent) => {
      if (event.target) clicks.push(event.target);
      event.preventDefault();
    };
    fixture.addEventListener('click', recordClick);
    try {
      await preferences.setMousePressed('#nav-fixture [part="label"] ki-icon');
      await preferences.setMousePressed(null);
      expect(clicks).toEqual([mountedAnchor(item)]);
    } finally {
      fixture.removeEventListener('click', recordClick);
    }
  },
);

it('S28 exposes a disabled native tree link and blocks activation until enabled', async () => {
  const item = mount(rows.tree, '<a href="#archive">Archive</a>');
  item.setAttribute('disabled', '');
  const link = page.getByRole('link', { name: 'Archive' });
  await expect.element(link).toHaveAttribute('aria-disabled', 'true');
  await componentPart(item, 'row');
  const anchor = mountedAnchor(item);
  expect(
    anchor.dispatchEvent(
      new MouseEvent('click', {
        bubbles: true,
        cancelable: true,
        composed: true,
      }),
    ),
  ).toBe(false);

  item.removeAttribute('disabled');
  await expect.element(link).not.toHaveAttribute('aria-disabled');
  const clicks = interceptNavigation();
  await link.click();
  expect(clicks[0]?.target).toBe(anchor);
});

it.each([rows.sidebar, rows.mobile])(
  'includes the authored count in the accessible $tag link name',
  async (row) => {
    const item = mount(
      row,
      '<a href="#native">Destination<span class="count-label">, 3 new</span></a>',
    );
    item.setAttribute('count', '3');
    const countLabel = item.querySelector<HTMLElement>('.count-label');
    if (!countLabel) throw new Error('Missing authored count');
    countLabel.style.position = 'absolute';
    countLabel.style.clipPath = 'inset(50%)';
    const link = page.getByRole('link', { name: /^Destination\s*, 3 new$/u });
    await expect.element(link).toHaveAttribute('href', '#native');
    expect(link.element()).toBe(mountedAnchor(item));
  },
);

it.each([rows.sidebar, rows.mobile])(
  'updates $tag paint when the native current marker changes',
  async (row) => {
    const item = mount(row, marked);
    await expect.element(destination()).toBeVisible();
    const surface = await componentPart(item, row.part);
    const background = () => getComputedStyle(surface).backgroundColor;
    const current = background();
    try {
      await preferences.emulateReducedMotion('reduce');
      const anchor = mountedAnchor(item);
      anchor.setAttribute('aria-current', 'false');
      await expect.poll(background).not.toBe(current);
      anchor.setAttribute('aria-current', 'page');
      await expect.poll(background).toBe(current);
    } finally {
      await preferences.emulateReducedMotion(null);
    }
  },
);

const styleProperties = [
  'backgroundColor',
  'borderRadius',
  'color',
  'fontWeight',
  'minBlockSize',
  'minInlineSize',
  'outlineColor',
  'outlineOffset',
  'outlineStyle',
  'outlineWidth',
  'textDecorationLine',
  'transform',
] as const;

async function appearance(row: Row, child: boolean, current: boolean) {
  const item = mount(
    row,
    child ? (current ? marked : '<a href="#native">Destination</a>') : 'Destination',
    current && !child,
  );
  const link = destination();
  await expect.element(link).toBeVisible();
  const destinationElement = link.element() as HTMLElement;
  if (child) makeTabbableInMacWebKit(destinationElement);
  // In tree and the chrome-bearing navigation rows, focus and state paint
  // live on the row surface. The native target remains the actual link.
  const surface =
    row === rows.breadcrumb ? destinationElement : await componentPart(item, row.part);
  const indicator = item.shadowRoot?.querySelector('[part="indicator"]');
  const read = () => {
    const style = getComputedStyle(surface);
    const pill = current && row === rows.mobile && indicator ? getComputedStyle(indicator) : null;
    return {
      row: styleProperties.map((property) => style[property]),
      pill: pill && [pill.backgroundColor, pill.color, pill.outlineColor, pill.outlineWidth],
    };
  };
  await parkPointer();
  const rest = read();
  await link.hover();
  const hover = read();
  interceptNavigation();
  await preferences.setMousePressed('#nav-fixture a[href]');
  let pressed: ReturnType<typeof read>;
  try {
    pressed = read();
  } finally {
    await preferences.setMousePressed(null);
  }
  await parkPointer();
  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  await expect.poll(() => getComputedStyle(surface).outlineStyle).toBe('solid');
  return { rest, hover, pressed, focus: read() };
}

const themes = ['onmars', 'material3'] as const;
const schemes = ['light', 'dark', 'more contrast'] as const;

const colorSchemes = ['light', 'dark'] as const;
const appearances = themes.flatMap((theme) => colorSchemes.map((scheme) => ({ theme, scheme })));

async function compareBreadcrumbCurrent(): Promise<void> {
  fixture.innerHTML = `
    <ki-breadcrumb label="Authored">
      <ki-breadcrumb-item><a href="#native" aria-current="page">Destination</a></ki-breadcrumb-item>
    </ki-breadcrumb>
    <ki-breadcrumb label="Generated">
      <ki-breadcrumb-item href="#attribute">Destination</ki-breadcrumb-item>
    </ki-breadcrumb>`;
  await expect.element(destination()).toBeVisible();
  const crumb = fixture.querySelector<HTMLElement>('ki-breadcrumb[label="Generated"]');
  if (!crumb) throw new Error('Missing generated breadcrumb');
  const generated = await componentPart(crumb, 'current');
  const paint = (element: Element) => {
    const css = getComputedStyle(element);
    return [css.backgroundColor, css.color, css.textDecorationLine, css.fontWeight];
  };
  expect(paint(destination().element())).toEqual(paint(generated));
}

function parity(title: string, row: Row): void {
  it.each(appearances)(title, async ({ theme, scheme }) => {
    fixture.setAttribute('data-ki-theme', theme);
    mount(row, marked);
    await expect.element(destination()).toBeVisible();
    try {
      await preferences.emulateReducedMotion('reduce');
      await preferences.emulateColorScheme(scheme);
      expect(await appearance(row, true, false)).toEqual(await appearance(row, false, false));
      if (row === rows.breadcrumb) await compareBreadcrumbCurrent();
      if (row.current) {
        expect(await appearance(row, true, true)).toEqual(await appearance(row, false, true));
      }
      const witness = document.createElement('span');
      witness.style.backgroundColor = 'rgb(1, 2, 3)';
      fixture.append(witness);
      await preferences.emulateForcedColors('active');
      await new Promise((resolve) => requestAnimationFrame(resolve));
      const applied =
        matchMedia('(forced-colors: active)').matches &&
        getComputedStyle(witness).backgroundColor !== 'rgb(1, 2, 3)';
      if (server.browser === 'chromium') expect(applied).toBe(true);
      if (applied) {
        expect(await appearance(row, true, false)).toEqual(await appearance(row, false, false));
        if (row.current) {
          expect(await appearance(row, true, true)).toEqual(await appearance(row, false, true));
        }
      }
    } finally {
      await preferences.emulateForcedColors(null);
      await preferences.emulateReducedMotion(null);
      await preferences.emulateColorScheme(null);
    }
  });
}

parity('S14 matches the breadcrumb link paint in $theme / $scheme', rows.breadcrumb);
parity('S20 matches the sidebar link paint in $theme / $scheme', rows.sidebar);
parity('S15 matches the mobile link paint in $theme / $scheme', rows.mobile);
parity('S22 matches the list link paint in $theme / $scheme', rows.list);
parity('S27 matches the tree row paint in $theme / $scheme', rows.tree);

it.for(themes.flatMap((theme) => schemes.map((scheme) => ({ theme, scheme }))))(
  'has no axe violations across all native navigation rows in $theme / $scheme',
  async ({ theme, scheme }, test) => {
    fixture.setAttribute('data-ki-theme', theme);
    for (const row of Object.values(rows)) {
      mount(row, marked);
      await expect.element(destination()).toBeVisible();
      try {
        await preferences.emulateReducedMotion('reduce');
        await preferences.emulateColorScheme(scheme === 'dark' ? 'dark' : 'light');
        if (scheme === 'more contrast') {
          if (!(await preferences.emulateContrast('more'))) {
            markBrowserNotApplicable(test, 'The engine cannot emulate prefers-contrast');
          }
        }
        await expectAccessible({ include: [fixture], exclude: userAgentControls(fixture) });
      } finally {
        if (scheme === 'more contrast') await preferences.emulateContrast(null);
        await preferences.emulateColorScheme(null);
        await preferences.emulateReducedMotion(null);
      }
    }
  },
);
