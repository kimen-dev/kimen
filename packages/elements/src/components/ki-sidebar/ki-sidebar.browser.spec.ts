import { required } from '../../../browser-tests/display-structure';
import { expectCardSurface } from '../../../browser-tests/design-rules';
// @spec:106-ki-sidebar
import tokens from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { defineAllComponents } from '../../../browser-tests/all-components';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import sidebarDemos from './docs/site.mdx?raw';

const fixture = document.createElement('main');
const style = document.createElement('style');
const preferences = ['ki-test-sidebar:first', 'ki-test-sidebar:second'] as const;
const motion = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineAllComponents();
  style.textContent = tokens;
  document.head.append(style);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  for (const key of preferences) {
    localStorage.removeItem(key);
    localStorage.removeItem(`kimen.sidebar:${key}`);
  }
  await parkPointer();
});
afterAll(() => {
  style.remove();
  fixture.remove();
});

function mount(storageKey?: string): HTMLElement {
  const sidebar = document.createElement('ki-sidebar');
  sidebar.setAttribute('collapsible', '');
  if (storageKey) Object.assign(sidebar, { preference: { storageKey } });
  sidebar.innerHTML = `
    <span slot="brand">Kimen</span>
    <ki-sidebar-item href="#home" current>Home</ki-sidebar-item>
    <ki-sidebar-item href="#inbox" count="12">Inbox</ki-sidebar-item>
    <button slot="footer" type="button" tabindex="0">Ana Garcia</button>`;
  fixture.replaceChildren(sidebar);
  return sidebar;
}

it('S1 shows brand, expanded count and footer in layout order', async () => {
  const sidebar = mount();
  sidebar.style.blockSize = '300px';
  await expect.element(page.getByRole('navigation', { name: 'Main' })).toBeVisible();
  await expect.element(page.getByText('Kimen')).toBeVisible();
  await expect.element(page.getByText('12', { exact: true })).toBeVisible();
  const inbox = page.getByRole('link', { name: /^Inbox\s*,\s*12 new$/u });
  const footer = page.getByRole('button', { name: 'Ana Garcia' });
  await expect.element(inbox).toBeVisible();
  await expect.element(inbox).not.toHaveAttribute('aria-label');
  await expect.element(footer).toBeVisible();
  const footerBottom = footer.element().getBoundingClientRect().bottom;
  expect(footerBottom - inbox.element().getBoundingClientRect().bottom).toBeGreaterThan(24);
  expect(sidebar.getBoundingClientRect().bottom - footerBottom).toBeLessThan(24);
  await expectAccessible(fixture);
});

it('S2 restores the user toggle under its profile storage key only', async () => {
  localStorage.setItem(preferences[0], 'application data');
  mount(preferences[0]);
  await userEvent.click(page.getByRole('button', { name: 'Collapse sidebar' }));
  await expect.element(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  mount(preferences[0]);
  await expect.element(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
  mount(preferences[1]);
  await expect.element(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  expect(localStorage.getItem(preferences[0])).toBe('application data');
});

it('S4 retains focus on the same toggle and reports a single user change', async () => {
  const sidebar = mount();
  const change = vi.fn<(event: Event) => void>();
  sidebar.addEventListener('ki-sidebar-change', change);
  const control = page.getByRole('button', { name: 'Collapse sidebar' });
  await expect.element(control).toHaveAttribute('aria-expanded', 'true');
  const button = control.element() as HTMLButtonElement;
  button.focus();
  await userEvent.keyboard(' ');
  const expand = page.getByRole('button', { name: 'Expand sidebar' });
  await expect.element(expand).toHaveAttribute('aria-expanded', 'false');
  expect(sidebar.shadowRoot?.activeElement).toBe(button);
  expect(expand.element()).toBe(button);
  expect(change).toHaveBeenCalledTimes(1);
  expect(change.mock.calls[0]?.[0]).toMatchObject({ detail: { collapsed: true } });
});

it('S12 changes to rail width without animations under reduced motion', async () => {
  await motion.emulateReducedMotion('reduce');
  try {
    const sidebar = mount();
    await expect.element(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
    expect(sidebar.getBoundingClientRect().width).toBeCloseTo(240);
    await userEvent.click(page.getByRole('button', { name: 'Collapse sidebar' }));
    await expect.poll(() => Math.abs(sidebar.getBoundingClientRect().width - 64) < 0.5).toBe(true);
    expect(sidebar.shadowRoot?.querySelector('nav')?.getAnimations({ subtree: true })).toEqual([]);
  } finally {
    await motion.emulateReducedMotion(null);
  }
});

it('S13 keeps the configured row height in every frame after the sidebar changes mode', async () => {
  try {
    await motion.emulateReducedMotion('reduce');
    const sidebar = mount();
    const rowHeight = 48;
    sidebar.style.setProperty('--ki-sidebar-item-height', `${String(rowHeight)}px`);
    sidebar.style.setProperty('--ki-sidebar-collapsed-width', '44px');
    const items = [...sidebar.querySelectorAll('ki-sidebar-item')];
    for (const item of items) {
      item.textContent = 'Project settings and access';
    }
    const collapse = page.getByRole('button', { name: 'Collapse sidebar' });
    await expect.element(collapse).toBeVisible();
    const toggle = collapse.element() as HTMLButtonElement;
    await expect
      .poll(() => items.every((item) => Boolean(item.shadowRoot?.querySelector('[part="item"]'))))
      .toBe(true);
    const measure = () => ({
      width: sidebar.getBoundingClientRect().width,
      heights: items.map((item) => item.getBoundingClientRect().height),
      clipped: items.map((item) => {
        const label = item.shadowRoot?.querySelector('[part="label"]');
        return Boolean(label && getComputedStyle(label).clipPath !== 'none');
      }),
    });
    const expanded = measure();
    expect(expanded.heights).toEqual([rowHeight, rowHeight]);
    expect(expanded.clipped).toEqual([false, false]);
    // Sample the layout the toggle frame paints, at the reflected attribute and
    // before a child re-render could correct it, then each of the next four frames.
    const sampleToggle = async () => {
      const toggleFrame = await new Promise<ReturnType<typeof measure>>((resolve) => {
        const observer = new MutationObserver(() => {
          observer.disconnect();
          resolve(measure());
        });
        observer.observe(sidebar, { attributes: true, attributeFilter: ['collapsed'] });
        toggle.click();
      });
      const samples = [toggleFrame];
      for (let frame = 0; frame < 4; frame++) {
        samples.push(
          await new Promise((resolve) =>
            requestAnimationFrame(() => {
              resolve(measure());
            }),
          ),
        );
      }
      return samples;
    };
    // A ResizeObserver also reports each frame's item layout just before paint.
    const laidOut: number[] = [];
    const resize = new ResizeObserver((entries) => {
      for (const entry of entries) laidOut.push(entry.borderBoxSize[0]?.blockSize ?? Number.NaN);
    });
    for (const item of items) resize.observe(item);
    const rail = await sampleToggle();
    await expect.element(page.getByRole('button', { name: 'Expand sidebar' })).toBeVisible();
    const open = await sampleToggle();
    resize.disconnect();
    for (const sample of rail) {
      expect(sample.width).toBeLessThan(expanded.width);
      expect(sample.heights).toEqual([rowHeight, rowHeight]);
      expect(sample.clipped).toEqual([true, true]);
    }
    for (const sample of open) {
      expect(sample.width).toBe(expanded.width);
      expect(sample.heights).toEqual([rowHeight, rowHeight]);
      expect(sample.clipped).toEqual([false, false]);
    }
    expect(laidOut.length).toBeGreaterThan(0);
    expect(laidOut.filter((height) => height !== rowHeight)).toEqual([]);
    await expect.element(page.getByRole('button', { name: 'Collapse sidebar' })).toBeVisible();
  } finally {
    await motion.emulateReducedMotion(null);
  }
});

it.each(['expanded', 'rail'])(
  'S16 matches the medium button height and corner in %s mode',
  async (mode) => {
    await motion.emulateReducedMotion('reduce');
    try {
      const sidebar = mount();
      sidebar.toggleAttribute('collapsed', mode === 'rail');
      const reference = document.createElement('ki-button');
      reference.setAttribute('size', 'md');
      reference.textContent = 'Reference';
      fixture.append(reference);
      await expect
        .element(
          page.getByRole('button', {
            name: mode === 'rail' ? 'Expand sidebar' : 'Collapse sidebar',
          }),
        )
        .toBeVisible();
      const button = page.getByRole('button', { name: 'Reference' });
      const link = page.getByRole('link', { name: 'Home' });
      await expect.element(button).toBeVisible();
      await expect.element(link).toBeVisible();
      expect(link.element().getBoundingClientRect().height).toBeCloseTo(
        button.element().getBoundingClientRect().height,
      );
      expect(getComputedStyle(link.element()).borderStartStartRadius).toBe(
        getComputedStyle(button.element()).borderStartStartRadius,
      );
    } finally {
      await motion.emulateReducedMotion(null);
    }
  },
);

it('starts the demo footer button name with its visible initials', async () => {
  const demo = /<Demo code=\{`(<ki-sidebar [\s\S]*?<\/ki-sidebar>)`\}/u.exec(sidebarDemos)?.[1];
  if (!demo) throw new Error('Expected the expanded sidebar demo');
  fixture.innerHTML = demo;
  const label = fixture.querySelector('ki-button[slot="footer"]')?.textContent.trim();
  expect(label).toBe('AG');
  await expect.element(page.getByRole('button', { name: /^AG\b/u })).toBeVisible();
});

it('S21 uses the onmars card surface', async () => {
  const host = mount();
  await expect.poll(() => host.shadowRoot?.querySelector('[part="nav"]')).toBeTruthy();
  expectCardSurface(required(host.shadowRoot?.querySelector('[part="nav"]')));
});
