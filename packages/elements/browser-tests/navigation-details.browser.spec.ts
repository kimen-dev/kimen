// Small layout and behaviour contracts of the menus and navigation components.
import '../icons/house.js';
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineAllComponents } from './all-components';
import { parkPointer } from './axe';

const apple = /Mac|iPhone|iPad|iPod/u.test(navigator.platform);

beforeAll(() => {
  defineAllComponents();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  document.head.append(style);
});

afterEach(async () => {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('lang');
  await page.viewport(414, 896);
  await parkPointer();
});

function mount(html: string): void {
  document.body.innerHTML = html;
}

function query(selector: string): HTMLElement {
  const element = document.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

function inside(host: HTMLElement, selector: string): HTMLElement {
  const element = host.shadowRoot?.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Missing ${selector}`);
  return element;
}

const title = 'Confirm the billing details and the delivery address for every one here';

describe.each([title, title.replaceAll(' ', '')])('a stepper titled %s', (label) => {
  it.each(['<ki-step state="current">', '<ki-step state="done" href="#a">'])(
    'wraps a vertical title at 360px from %s',
    async (step) => {
      await page.viewport(360, 700);
      mount(
        `<ki-stepper orientation="vertical" label="Checkout">${step}${label}</ki-step><ki-step>Pay</ki-step></ki-stepper>`,
      );
      await expect
        .poll(() => query('ki-stepper').shadowRoot?.querySelector('[part="title"]'))
        .toBeTruthy();

      await expect.poll(() => document.documentElement.scrollWidth).toBeLessThanOrEqual(360);
      const painted = () => inside(query('ki-stepper'), '[part="title"]').getBoundingClientRect();
      await expect.poll(() => painted().height).toBeGreaterThan(30);
      expect(painted().right).toBeLessThanOrEqual(360);
    },
  );

  it('does not widen the page when horizontal', async () => {
    await page.viewport(500, 700);
    mount(
      `<ki-stepper label="Checkout"><ki-step state="current">${label} ${label}</ki-step><ki-step>Pay</ki-step></ki-stepper>`,
    );
    await expect
      .poll(() => query('ki-stepper').shadowRoot?.querySelector('[part="title"]'))
      .toBeTruthy();

    await expect.poll(() => document.documentElement.scrollWidth).toBeLessThanOrEqual(500);
  });
});

async function openMenu(items: string, filter = ''): Promise<HTMLElement> {
  mount(
    `<div style="display:flex;justify-content:flex-end"><button id="trigger" type="button">Menu</button></div>
     <ki-menu anchor="trigger" label="Actions" ${filter}>${items}</ki-menu>`,
  );
  document.body.style.margin = '0';
  const menu = query('ki-menu') as HTMLElement & { open: boolean };
  menu.open = true;
  await expect.poll(() => inside(menu, '[part="popup"]').matches(':popover-open')).toBe(true);
  return menu;
}

it('menu filter ignores diacritics', async () => {
  await openMenu(
    '<ki-menu-item value="a">Configuración</ki-menu-item><ki-menu-item value="b">Salir</ki-menu-item>',
    'filter-label="Filter"',
  );
  const field = inside(query('ki-menu'), '[part="filter"]') as HTMLInputElement;
  await userEvent.fill(field, 'configuracion');

  await expect.poll(() => query('[value="b"]').hasAttribute('data-menu-filtered')).toBe(true);
  expect(query('[value="a"]').hasAttribute('data-menu-filtered')).toBe(false);
});

it.each(['ltr', 'rtl'])('menu keeps a margin from the window edge (%s)', async (dir) => {
  document.documentElement.dir = dir;
  try {
    const menu = await openMenu('<ki-menu-item value="a">A rather long action name</ki-menu-item>');
    const popup = inside(menu, '[part="popup"]');
    if (dir === 'rtl') query('#trigger').parentElement?.style.setProperty('justify-content', 'end');
    window.dispatchEvent(new Event('resize'));
    const gap = Number.parseFloat(getComputedStyle(popup).paddingBlockStart);

    await expect
      .poll(() => {
        const box = popup.getBoundingClientRect();
        return Math.min(box.left, document.documentElement.clientWidth - box.right);
      })
      .toBeGreaterThanOrEqual(gap - 0.5);
  } finally {
    document.documentElement.removeAttribute('dir');
  }
});

it.each([
  ['Mod+,', apple ? '⌘,' : 'Ctrl+,'],
  ['Mod+Shift+P', apple ? '⌘⇧P' : 'Ctrl+Shift+P'],
  ['⌘D', '⌘D'],
  ['F2', 'F2'],
])('menu item prints the shortcut %s as %s', async (shortcut, printed) => {
  const menu = await openMenu(`<ki-menu-item value="a" shortcut="${shortcut}">Act</ki-menu-item>`);
  const item = menu.querySelector('ki-menu-item') as HTMLElement;

  expect(inside(item, '[part="shortcut"]').textContent).toBe(printed);
  expect(inside(item, '[part="shortcut"]').getAttribute('aria-hidden')).toBe('true');
});

it('menu item localizes the key names of a shortcut', async () => {
  await import('../locales/es.js');
  document.documentElement.lang = 'es';
  const menu = await openMenu('<ki-menu-item value="a" shortcut="Shift+F2">Act</ki-menu-item>');
  const item = menu.querySelector('ki-menu-item') as HTMLElement;

  await expect
    .poll(() => inside(item, '[part="shortcut"]').textContent)
    .toBe(apple ? '⇧F2' : 'Mayús+F2');
});

it.each([320, 414])('mobile nav counter clears the icon at %ipx', async (width) => {
  await page.viewport(width, 700);
  const item = (label: string, count = '') =>
    `<ki-mobile-nav-item icon-name="house" ${count}><a href="#${label}">${label}</a></ki-mobile-nav-item>`;
  mount(
    `<ki-mobile-nav label="Primary">${item('Home')}${item('Runs')}${item('Data')}${item('Team')}${item('Inbox', 'count="120"')}</ki-mobile-nav>`,
  );
  const host = query('[count]');
  await expect.poll(() => host.shadowRoot?.querySelector('ki-counter')).toBeTruthy();
  const icon = () => inside(host, '[part="indicator"] ki-icon').getBoundingClientRect();
  const counter = () => inside(host, 'ki-counter').getBoundingClientRect();
  await expect.poll(() => counter().width).toBeGreaterThan(0);

  // Lucide glyphs keep a twelfth of their box clear on every side.
  const margin = icon().width / 12;
  const covered = Math.min(
    icon().right - margin - counter().left,
    counter().bottom - icon().top - margin,
  );
  expect(covered).toBeLessThanOrEqual(0.5);
  const pill = inside(inside(host, 'ki-counter'), '[part="indicator"]');
  const digits = pill.firstElementChild?.getBoundingClientRect();
  expect(digits?.right).toBeLessThanOrEqual(pill.getBoundingClientRect().right);
  expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
});

it('a link underlined on hover keeps the line height and a 24px target', async () => {
  mount(
    `<p style="line-height:20px;font-size:14px" id="plain">Read <ki-link href="#a">the guide</ki-link> first.</p>
     <p style="line-height:20px;font-size:14px" id="hover">Read <ki-link href="#a" underline="hover">the guide</ki-link> first.</p>`,
  );
  const link = () => inside(query('#hover ki-link'), 'a');
  await expect.poll(() => query('#hover ki-link').shadowRoot?.querySelector('a')).toBeTruthy();

  expect(query('#hover').getBoundingClientRect().height).toBe(
    query('#plain').getBoundingClientRect().height,
  );
  expect(link().getBoundingClientRect().height).toBeGreaterThanOrEqual(24);
  expect(link().getBoundingClientRect().width).toBeGreaterThanOrEqual(24);
});

it('load-more drops the button when nothing is left and keeps focus', async () => {
  mount('<ki-pagination variant="load-more" shown="10" total="20"></ki-pagination>');
  const host = query('ki-pagination') as HTMLElement & { shown: number };
  const loaded = vi.fn(() => (host.shown = 20));
  host.addEventListener('ki-load-more', loaded);
  await expect.poll(() => host.shadowRoot?.querySelector('ki-button')).toBeTruthy();
  inside(host, 'ki-button').focus();

  await userEvent.keyboard('{Enter}');

  await expect.poll(() => host.shadowRoot?.querySelector('ki-button')).toBeNull();
  const status = inside(host, '[role="status"]');
  expect(status.textContent).toBe('Showing 20 of 20 results');
  expect(loaded).toHaveBeenCalledOnce();
  await expect.poll(() => host.shadowRoot?.activeElement).toBe(status);
});

it('load-more leaves focus alone when the person is elsewhere', async () => {
  mount('<input><ki-pagination variant="load-more" shown="10" total="20"></ki-pagination>');
  const host = query('ki-pagination') as HTMLElement & { shown: number };
  await expect.poll(() => host.shadowRoot?.querySelector('ki-button')).toBeTruthy();
  query('input').focus();

  host.shown = 20;

  await expect.poll(() => host.shadowRoot?.querySelector('ki-button')).toBeNull();
  expect(document.activeElement).toBe(query('input'));
});
