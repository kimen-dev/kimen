// @spec:104-ki-fab
import '../../../icons/pencil.js';
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import {
  expectFabHoverPaint,
  expectFabKeyboardPress,
  expectFabStates,
  layeredLuminance,
  tokenColor,
} from '../../../browser-tests/fab-state';
import { defineCustomElement as defineButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as defineFab } from '../../../dist/components/ki-fab.js';
import { expectFocused } from '../../../browser-tests/release-focus';

const styles = document.createElement('style');
const fixture = document.createElement('div');
fixture.id = 'fab-test-fixture';

const browser = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateReducedMotion: (motion: 'reduce' | null) => Promise<void>;
};
const compose = page.getByRole('button', { name: 'Compose', exact: true });
const composeText = page.getByText('Compose', { exact: true });
const scrollablePage = '<main style="min-block-size:calc(200vh + 600px)">Drafts</main>';
const scrollFab =
  '<ki-fab label="Compose" icon-name="pencil" extended collapse-on-scroll position="fixed"></ki-fab>';
const slottedIcon =
  '<svg slot="icon" role="img" aria-label="Pencil" viewBox="0 0 24 24">' +
  '<path d="M12 4v16M4 12h16" fill="none" stroke="currentColor"/></svg>';

beforeAll(() => {
  defineFab();
  defineButton();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  fixture.removeAttribute('style');
  fixture.removeAttribute('dir');
  delete fixture.dataset.kiTheme;
  window.scrollTo(0, 0);
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function host(): HTMLElement {
  const element = fixture.querySelector('ki-fab');
  if (!element) throw new Error('Missing FAB');
  return element;
}

function partOf(element: HTMLElement, name: string): HTMLElement {
  const part = element.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!part) throw new Error(`The FAB did not render part="${name}"`);
  return part;
}

async function scrollPageTo(top: number): Promise<void> {
  const { scrollHeight, clientHeight } = document.documentElement;
  const target = Math.min(top, scrollHeight - clientHeight);
  window.scrollTo({ top, behavior: 'instant' });
  await expect.poll(() => Math.abs(window.scrollY - target)).toBeLessThan(1);
}

async function mountScrollFab(): Promise<HTMLElement> {
  fixture.innerHTML = scrollablePage + scrollFab;
  await expect.element(composeText).toBeVisible();
  return host();
}

async function expectCollapsed(control: HTMLElement): Promise<void> {
  await expect.element(composeText).not.toBeVisible();
  await expect
    .poll(() => {
      const { width, height } = control.getBoundingClientRect();
      return Math.max(Math.abs(width - 48), Math.abs(height - 48));
    })
    .toBeLessThan(0.5);
}

it.each([
  ['', 48, 20, '12px'],
  ['size="lg"', 56, 24, '14px'],
  ['size="xl"', 56, 24, '14px'],
] as const)(
  'S1: paints the icon FAB (%s) at %dpx square',
  async (size, width, iconSize, radius) => {
    fixture.innerHTML = `<ki-fab label="Compose" icon-name="pencil" ${size}></ki-fab>`;
    await expect.element(compose).toBeVisible();
    await expect.element(composeText).not.toBeInTheDocument();

    const control = partOf(host(), 'control');
    const rect = control.getBoundingClientRect();
    expect(getComputedStyle(control).borderStartStartRadius).toBe(radius);
    expect(rect.width).toBeCloseTo(width, 0);
    expect(rect.height).toBeCloseTo(width, 0);
    await expect
      .poll(() => {
        const svg = partOf(host(), 'icon')
          .querySelector('ki-icon')
          ?.shadowRoot?.querySelector('svg');
        return svg?.getBoundingClientRect().width ?? 0;
      })
      .toBeCloseTo(iconSize, 0);
  },
);

it('S2: the extended control shows the supplied glyph in place of the named glyph', async () => {
  fixture.innerHTML = `<ki-fab label="Compose" icon-name="pencil" extended>${slottedIcon}</ki-fab>`;
  await expect.element(composeText).toBeVisible();
  const icon = partOf(host(), 'icon');
  const slot = icon.querySelector<HTMLSlotElement>('slot[name="icon"]');
  expect(slot?.assignedElements()).toEqual([host().querySelector('svg')]);
  const supplied = host().querySelector('svg');
  expect(supplied?.getBoundingClientRect().width).toBeGreaterThan(0);
  expect(icon.querySelector('ki-icon')?.getBoundingClientRect().width ?? 0).toBe(0);
});

it('S3: a pointer activation bubbles one trusted click to the page', async () => {
  fixture.innerHTML = '<main><ki-fab label="Compose" icon-name="pencil"></ki-fab></main>';
  const click = vi.fn<(event: MouseEvent) => void>();
  fixture.querySelector('main')?.addEventListener('click', click);

  await compose.click();

  expect(click).toHaveBeenCalledTimes(1);
  expect(click.mock.calls[0]?.[0]).toBeInstanceOf(MouseEvent);
  expect(click.mock.calls[0]?.[0]?.isTrusted).toBe(true);
});

it('S4: downwards page scrolling hides the label and preserves focus and name', async () => {
  const fab = await mountScrollFab();
  const control = partOf(fab, 'control');
  control.focus({ preventScroll: true });

  await scrollPageTo(240);
  await expectCollapsed(control);

  await expect.element(compose).toBeVisible();
  expect(fab.shadowRoot?.activeElement).toBe(control);
});

it('S5: upwards page scrolling restores the label next to the icon', async () => {
  const fab = await mountScrollFab();
  const control = partOf(fab, 'control');
  await scrollPageTo(240);
  await expectCollapsed(control);

  await scrollPageTo(120);

  await expect.element(composeText).toBeVisible();
  await expect.poll(() => control.getBoundingClientRect().width).toBeGreaterThan(48);
});

it('S6: the fixed FAB clears mobile navigation and the page leaves space for its last item', async () => {
  fixture.style.setProperty('--ki-fab-mobile-nav-block-size', '64px');
  fixture.innerHTML =
    '<main style="padding-block-end:calc(var(--ki-fab-size) + 32px + var(--ki-fab-mobile-nav-block-size))">' +
    '<div style="block-size:180vh">Drafts</div><button type="button">Last draft</button></main>' +
    '<ki-fab label="Compose" icon-name="pencil" position="fixed"></ki-fab>' +
    '<nav aria-label="Mobile navigation" style="position:fixed;inset-inline:0;inset-block-end:0;' +
    'block-size:var(--ki-fab-mobile-nav-block-size)">Inbox</nav>';
  await expect.element(compose).toBeVisible();

  await scrollPageTo(document.documentElement.scrollHeight);

  const control = partOf(host(), 'control').getBoundingClientRect();
  const nav = fixture.querySelector('nav')?.getBoundingClientRect();
  const lastItem = fixture.querySelector('main button')?.getBoundingClientRect();
  if (!nav || !lastItem) throw new Error('Missing fixed layout fixture');
  expect(document.documentElement.clientWidth - control.right).toBeCloseTo(16, 0);
  expect(nav.top - control.bottom).toBeCloseTo(16, 0);
  expect(lastItem.top).toBeGreaterThanOrEqual(0);
  expect(lastItem.bottom).toBeLessThan(control.top);
});

it.each([
  ['Enter', '{Enter}'],
  ['Space', ' '],
] as const)('S7: Tab reaches the button and %s activates it once', async (_name, key) => {
  fixture.innerHTML =
    '<input aria-label="Before"><ki-fab label="Compose" icon-name="pencil"></ki-fab>';
  await expect.element(compose).toBeVisible();
  const fab = host();
  const control = partOf(fab, 'control');
  control.tabIndex = 0;
  const click = vi.fn();
  fab.addEventListener('click', click);
  fixture.querySelector('input')?.focus();

  await userEvent.keyboard('{Tab}');

  expect(fab.shadowRoot?.activeElement).toBe(control);
  expect(control.matches(':focus-visible')).toBe(true);
  expect(Number.parseFloat(getComputedStyle(control).outlineWidth)).toBeGreaterThan(0);
  await userEvent.keyboard(key);
  expect(click).toHaveBeenCalledTimes(1);
});

it('S8: Enter on the link follows its native destination', async () => {
  fixture.innerHTML =
    '<ki-fab label="Projects" icon-name="pencil" href="#projects"></ki-fab>' +
    '<main id="projects">Your projects</main>';
  await expect.element(page.getByRole('link', { name: 'Projects', exact: true })).toBeVisible();
  const control = partOf(host(), 'control');
  control.focus();
  const originalUrl = window.location.href;
  try {
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => window.location.hash).toBe('#projects');
  } finally {
    window.history.replaceState(window.history.state, '', originalUrl);
  }
});

it('S9: the accessible button name excludes a supplied glyph with its own name', async () => {
  fixture.innerHTML = `<main><ki-fab label="Compose">${slottedIcon}</ki-fab></main>`;
  await expect.element(compose).toBeVisible();
  const fab = host();
  expect(fab.querySelector('svg')?.getBoundingClientRect().width ?? 0).toBeGreaterThan(0);
  expect(partOf(fab, 'icon').getAttribute('aria-hidden')).toBe('true');

  // The ARIA snapshot follows the supplied SVG through its shadow slot.
  const snapshot = await browser.ariaSnapshot('#fab-test-fixture');
  expect(snapshot.match(/^\s*- button\b/gmu) ?? []).toHaveLength(1);
  expect(snapshot).toContain('button "Compose"');
  expect(snapshot).not.toContain('Pencil');
  expect(snapshot).not.toMatch(/^\s*-\s+img\b/mu);
  await expectAccessible(fixture);
});

it('S10: the fixed control follows the main content in keyboard order', async () => {
  fixture.innerHTML =
    '<main><input aria-label="First draft"><input aria-label="Last draft"></main>' +
    '<ki-fab label="Compose" icon-name="pencil" position="fixed"></ki-fab>';
  await expect.element(compose).toBeVisible();
  const fab = host();
  const control = partOf(fab, 'control');
  control.tabIndex = 0;
  fixture.querySelector('input')?.focus();

  await userEvent.keyboard('{Tab}');
  await expectFocused(page.getByRole('textbox', { name: 'Last draft' }));
  await userEvent.keyboard('{Tab}');

  expect(fab.shadowRoot?.activeElement).toBe(control);
});

it('S11: the default variant repaints with the overridden semantic fill and ink', async () => {
  const root = document.documentElement.style;
  root.setProperty('--ki-surface-primary-low-em', 'rgb(15, 35, 71)');
  root.setProperty('--ki-text-primary-on-primary-light', 'rgb(246, 244, 241)');
  try {
    fixture.innerHTML = '<ki-fab label="Compose" icon-name="pencil" extended></ki-fab>';
    await expect.element(composeText).toBeVisible();
    expect(getComputedStyle(partOf(host(), 'control')).backgroundColor).toBe('rgb(15, 35, 71)');
    expect(getComputedStyle(partOf(host(), 'label')).color).toBe('rgb(246, 244, 241)');
  } finally {
    root.removeProperty('--ki-surface-primary-low-em');
    root.removeProperty('--ki-text-primary-on-primary-light');
  }
});

it('S12: a fixed FAB moves to the left viewport edge in RTL', async () => {
  fixture.dir = 'rtl';
  fixture.innerHTML = '<ki-fab label="Compose" icon-name="pencil" position="fixed"></ki-fab>';
  await expect.element(compose).toBeVisible();

  const rect = partOf(host(), 'control').getBoundingClientRect();
  expect(rect.left).toBeCloseTo(16, 0);
  expect(document.documentElement.clientHeight - rect.bottom).toBeCloseTo(16, 0);
});

it('S13: reduced motion collapses the FAB without a shrink animation', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    const fab = await mountScrollFab();
    const control = partOf(fab, 'control');

    await scrollPageTo(240);
    await expectCollapsed(control);

    const paint = getComputedStyle(control);
    expect(paint.animationName).toBe('none');
    expect(paint.transitionDuration.split(',').map(Number.parseFloat)).toEqual(
      paint.transitionDuration.split(',').map(() => 0),
    );
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S15: disabling scroll collapse restores and keeps the label', async () => {
  const fab = await mountScrollFab();
  const control = partOf(fab, 'control');
  await scrollPageTo(240);
  await expectCollapsed(control);

  fab.removeAttribute('collapse-on-scroll');
  await expect.element(composeText).toBeVisible();
  await scrollPageTo(480);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));

  await expect.element(composeText).toBeVisible();
});

it.each([
  ['', 'lg', 48, '12px', 20],
  ['size="lg"', 'xl', 56, '14px', 24],
  ['size="xl"', 'xl', 56, '14px', 24],
] as const)(
  'S19: the onmars extended FAB (%s) matches a %s button',
  async (size, buttonSize, height, radius, iconSize) => {
    fixture.innerHTML =
      `<ki-fab label="Compose" icon-name="pencil" extended ${size}></ki-fab>` +
      `<ki-button size="${buttonSize}"><ki-icon name="pencil" slot="start"></ki-icon>Sized button</ki-button>`;
    await expect.element(compose).toBeVisible();
    await expect.element(page.getByRole('button', { name: 'Sized button' })).toBeVisible();
    const buttonHost = fixture.querySelector<HTMLElement>('ki-button');
    if (!buttonHost) throw new Error('Missing sized button');
    const button = partOf(buttonHost, 'button');
    const fab = partOf(host(), 'control');
    const paint = getComputedStyle(fab);
    const buttonPaint = getComputedStyle(button);
    expect(fab.offsetHeight).toBe(height);
    expect(fab.offsetHeight).toBe(button.offsetHeight);
    expect(paint.borderStartStartRadius).toBe(radius);
    expect(paint.borderStartStartRadius).toBe(buttonPaint.borderStartStartRadius);
    const label = getComputedStyle(partOf(host(), 'label'));
    const buttonLabel = getComputedStyle(partOf(buttonHost, 'label'));
    expect(label.fontSize).toBe(buttonLabel.fontSize);
    expect(label.lineHeight).toBe(buttonLabel.lineHeight);
    expect(label.fontWeight).toBe('600');
    expect(label.fontWeight).toBe(buttonLabel.fontWeight);
    const buttonIcon = buttonHost.querySelector('ki-icon');
    const fabIcon = partOf(host(), 'icon');
    expect(fabIcon.offsetWidth).toBe(iconSize);
    await expect
      .poll(() => buttonIcon?.shadowRoot?.querySelector('svg')?.getBoundingClientRect().width)
      .toBe(fabIcon.offsetWidth);
  },
);

it('S20: the Material 3 default FAB retains its geometry', async () => {
  fixture.dataset.kiTheme = 'material3';
  fixture.innerHTML = '<ki-fab label="Compose" icon-name="pencil"></ki-fab>';
  await expect.element(compose).toBeVisible();
  const fab = partOf(host(), 'control');
  expect(fab.offsetWidth).toBe(56);
  expect(fab.offsetHeight).toBe(56);
  expect(getComputedStyle(fab).borderStartStartRadius).toBe('16px');
  expect(partOf(host(), 'icon').offsetWidth).toBe(24);
});

it.each(['onmars', 'material3'] as const)(
  'S17 S18: the %s FAB responds to hover and press',
  async (theme) => {
    fixture.dataset.kiTheme = theme;
    fixture.innerHTML = '<ki-fab label="Compose"></ki-fab>';
    await expect.element(compose).toBeVisible();
    await expectFabStates(partOf(host(), 'control'), '--ki-fab', 'no-preference');
  },
);

it.each(['secondary', 'primary', 'surface'])(
  'S21: the %s FAB reads its own state tokens',
  async (variant) => {
    fixture.innerHTML = `<ki-fab label="Compose" variant="${variant}"></ki-fab>`;
    await expect.element(compose).toBeVisible();
    const suffix = variant === 'secondary' ? '' : `-${variant}`;
    await expectFabStates(partOf(host(), 'control'), `--ki-fab${suffix}`, 'reduce', {
      override: true,
    });
  },
);

it.each([
  ['primary', '--ki-button-primary-neutral-hover-bg'],
  ['surface', '--ki-button-secondary-neutral-hover-bg'],
])(
  'S22: the onmars %s FAB uses the button hover fill and raises from e2 to e3',
  async (variant, fill) => {
    fixture.innerHTML = `<ki-fab label="Compose" variant="${variant}"></ki-fab>`;
    await expect.element(compose).toBeVisible();
    await expectFabHoverPaint(partOf(host(), 'control'), fill, 'e3');
  },
);

it.each(['reduce', 'no-preference'] as const)(
  'S23: a focused FAB button gives feedback before Space activates it (motion %s)',
  async (motion) => {
    fixture.innerHTML = '<ki-fab label="Compose"></ki-fab>';
    await expect.element(compose).toBeVisible();
    const fab = host();
    const clicks = vi.fn();
    fab.addEventListener('click', clicks);
    await expectFabKeyboardPress(partOf(fab, 'control'), '--ki-fab', motion);
    expect(clicks).toHaveBeenCalledTimes(1);
  },
);

it('S24: the default onmars FAB keeps its tint one step darker on hover', async () => {
  fixture.innerHTML = '<ki-fab label="Compose"></ki-fab>';
  await expect.element(compose).toBeVisible();
  const control = partOf(host(), 'control');
  const tint = tokenColor(control, '--ki-surface-primary-low-em');
  const layer = tokenColor(control, '--ki-button-secondary-hover-overlay');
  const neutral = tokenColor(control, '--ki-button-secondary-neutral-hover-bg');
  expect(getComputedStyle(control).backgroundColor).toBe(tint);
  expect(neutral).not.toBe(tint);

  await expectFabHoverPaint(control, '--ki-surface-primary-low-em', 'e3');
  const hovered = getComputedStyle(control);
  expect(hovered.backgroundColor).not.toBe(neutral);
  expect(hovered.backgroundImage).toContain(`linear-gradient(${layer}, ${layer})`);
  expect(layeredLuminance(layer, tint)).toBeLessThan(layeredLuminance('rgba(0, 0, 0, 0)', tint));
});
