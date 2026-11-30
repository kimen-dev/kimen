// @spec:096-ki-breadcrumb
// @spec:106-ki-sidebar
// @spec:107-interactive-list
// @spec:119-ki-mobile-nav
// @spec:122-ki-tree
import onmarsCss from '@kimen/tokens/css?raw';
import baseCss from '@kimen/tokens/css/base?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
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
import { expectAccessible, parkPointer } from './axe';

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
  style.textContent = onmarsCss + material3Css;
  document.head.append(style);
  fixture = document.createElement('main');
  fixture.id = 'nav-fixture';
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
it('S19 preserves the native list destination', () => nativeDestination(rows.list));
it('S24 preserves the native tree destination', () => nativeDestination(rows.tree));

async function tabThrough(row: Row): Promise<void> {
  const anchor = mountedAnchor(mount(row, native));
  await expect.element(destination()).toBeVisible();
  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(anchor);
  await userEvent.tab();
  await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();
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
  (trigger.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(page.getByRole('link', { name: 'Area' })).toHaveFocus();
  await userEvent.keyboard('{ArrowDown}');
  await expect.element(destination()).toHaveFocus();
  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
});

it('S18 tabs through the sidebar anchor once', () => tabThrough(rows.sidebar));
it('S18 follows the authored sidebar destination from the collapsed rail', async () => {
  const item = mount(rows.sidebar, native);
  const anchor = mountedAnchor(item);
  fixture.querySelector('ki-sidebar')?.setAttribute('collapsed', '');
  await expect.element(item).toHaveAttribute('data-rail');
  await expect.element(destination()).toHaveAttribute('href', '#native');

  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(anchor);

  const clicks = interceptNavigation();
  await preferences.setMousePressed('#nav-fixture ki-sidebar-item [part="start"]');
  await preferences.setMousePressed(null);
  expect(clicks[0]?.target).toBe(anchor);
});

it('S13 tabs through the mobile anchor once', () => tabThrough(rows.mobile));
it('S20 tabs through the list anchor once', () => tabThrough(rows.list));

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
  await expect.element(guides).toHaveAttribute('tabindex', '0');
  fixture.querySelector('button')?.focus();
  await userEvent.tab();
  await expect.element(guides).toHaveFocus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(branch).toHaveAttribute('aria-expanded', 'true');
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(setup).toHaveFocus();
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
  await expect.element(page.getByRole('button', { name: 'After' })).toHaveFocus();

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
it('S21 exposes the authored list name and current page', () => accessibleDestination(rows.list));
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

const styleProperties = [
  'backgroundColor',
  'borderRadius',
  'color',
  'minBlockSize',
  'minInlineSize',
  'outlineColor',
  'outlineOffset',
  'outlineStyle',
  'outlineWidth',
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
  // In tree and the chrome-bearing navigation rows, focus and state paint
  // live on the row surface. The native target remains the actual link.
  const surface = item.shadowRoot?.querySelector(`[part="${row.part}"]`) ?? link.element();
  const read = () => {
    const style = getComputedStyle(surface);
    return styleProperties.map((property) => style[property]);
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
  const focus = read();
  expect(getComputedStyle(surface).outlineStyle).toBe('solid');
  return { rest, hover, pressed, focus };
}

const themes = ['onmars', 'material3'] as const;
const schemes = ['light', 'dark', 'more contrast'] as const;

function parity(title: string, row: Row): void {
  it.each(themes)(title, async (theme) => {
    fixture.setAttribute('data-ki-theme', theme);
    await preferences.emulateReducedMotion('reduce');
    try {
      expect(await appearance(row, true, false)).toEqual(await appearance(row, false, false));
      if (row.current) {
        expect(await appearance(row, true, true)).toEqual(await appearance(row, false, true));
      }
      await preferences.emulateForcedColors('active');
      if (matchMedia('(forced-colors: active)').matches) {
        expect(await appearance(row, true, false)).toEqual(await appearance(row, false, false));
      }
    } finally {
      await preferences.emulateForcedColors(null);
      await preferences.emulateReducedMotion(null);
    }
  });
}

parity('S14 matches the breadcrumb link paint in %s', rows.breadcrumb);
parity('S20 matches the sidebar link paint in %s', rows.sidebar);
parity('S15 matches the mobile link paint in %s', rows.mobile);
parity('S22 matches the list link paint in %s', rows.list);
parity('S27 matches the tree row paint in %s', rows.tree);

it.for(themes.flatMap((theme) => schemes.map((scheme) => ({ theme, scheme }))))(
  'has no axe violations across all native navigation rows in $theme / $scheme',
  async ({ theme, scheme }, test) => {
    await preferences.emulateReducedMotion('reduce');
    try {
      await preferences.emulateColorScheme(scheme === 'dark' ? 'dark' : 'light');
      if (scheme === 'more contrast') {
        test.skip(!(await preferences.emulateContrast('more')));
      }
      fixture.setAttribute('data-ki-theme', theme);
      for (const row of Object.values(rows)) {
        mount(row, marked);
        await expect.element(destination()).toBeVisible();
        await expectAccessible(fixture);
      }
    } finally {
      await preferences.emulateContrast(null);
      await preferences.emulateColorScheme(null);
      await preferences.emulateReducedMotion(null);
    }
  },
);
