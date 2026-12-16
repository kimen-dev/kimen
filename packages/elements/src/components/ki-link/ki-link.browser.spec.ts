import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:070-ki-link
import tokensCss from '@kimen/tokens/css?raw';
import pageCss from '@kimen/tokens/css/base?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, page, server, userEvent } from 'vitest/browser';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { renderStory } from '../../../browser-tests/render-story';
import { defineCustomElement as defineIcon } from '../../../dist/components/ki-icon.js';
import { defineCustomElement } from '../../../dist/components/ki-link.js';
import storyMeta, { Playground, RunningText, Standalone, TrailingIcon } from './ki-link.stories';
import '../../../icons/arrow-right.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');
const media = commands as unknown as {
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
  emulateContrast: (mode: 'more' | null) => Promise<boolean>;
  emulateForcedColors: (mode: 'active' | null) => Promise<void>;
};
const nativeLinkCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  followScriptFreeLink: () => Promise<{
    registered: boolean;
    color: string;
    underline: string;
    thickness: string;
    offset: string;
  }>;
};

beforeAll(() => {
  defineCustomElement();
  defineIcon();
  // Give the entire text run the same typeface and canvas as a consumer page.
  styles.textContent = `${tokensCss}\n${material3Css}\n${pageCss}`;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  await parkPointer();
  fixture.replaceChildren();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

it.each([
  ['Playground', Playground, ['Read the catalog contract']],
  ['Running Text', RunningText, ['catalog contract']],
  ['Standalone', Standalone, ['Documentation', 'Changelog']],
  ['Trailing Icon', TrailingIcon, ['Catalog contract']],
] as const)(
  'follows every local %s story link to a visible target',
  async (_name, story, labels) => {
    renderStory(fixture, story, storyMeta.args);
    try {
      for (const name of labels) {
        const link = page.getByRole('link', { name, exact: true });
        await expect.element(link).toBeVisible();
        const hash = link.element().getAttribute('href');
        expect(hash).toMatch(/^#/u);
        await link.click();
        await expect.poll(() => location.hash).toBe(hash);
        const target = document.getElementById(hash?.slice(1) ?? '');
        expect(fixture.contains(target)).toBe(true);
        await expect.element(target).toBeVisible();
      }
    } finally {
      history.replaceState(null, '', location.pathname + location.search);
    }
  },
);

async function anchor(selector = 'ki-link'): Promise<HTMLAnchorElement> {
  const read = () => fixture.querySelector(selector)?.shadowRoot?.querySelector('[part="link"]');
  await expect.poll(read).toBeInstanceOf(HTMLAnchorElement);
  const part = read();
  if (!(part instanceof HTMLAnchorElement)) throw new Error('Missing native link part');
  return part;
}

it('S1 follows a destination on native link activation', async () => {
  fixture.innerHTML =
    '<p>Read the <ki-link href="#link-catalog">catalog contract</ki-link>.</p>' +
    '<section id="link-catalog">Catalog</section>';
  const url = location.href;
  try {
    await page.getByRole('link', { name: 'catalog contract' }).click();
    await expect.poll(() => location.hash).toBe('#link-catalog');
  } finally {
    history.replaceState(history.state, '', url);
  }
});

it('S2 forwards native attributes and preserves the empty download attribute', async () => {
  fixture.innerHTML =
    '<ki-link href="/report.csv" target="reports" rel="help" download="report.csv">Report</ki-link>';
  const part = await anchor();
  expect(part.getAttribute('href')).toBe('/report.csv');
  expect(part.getAttribute('target')).toBe('reports');
  expect(part.getAttribute('rel')).toBe('help');
  expect(part.getAttribute('download')).toBe('report.csv');

  const host = fixture.querySelector('ki-link');
  host?.setAttribute('download', '');
  await expect.poll(() => part.getAttribute('download')).toBe('');
  host?.removeAttribute('download');
  await expect.poll(() => part.hasAttribute('download')).toBe(false);
});

it('S1 preserves the difference between an omitted and an empty destination', async () => {
  fixture.innerHTML = '<ki-link>Catalog contract</ki-link>';
  const part = await anchor();
  expect(part.hasAttribute('href')).toBe(false);
  await expect
    .element(page.getByRole('link', { name: 'Catalog contract' }))
    .not.toBeInTheDocument();

  fixture.querySelector('ki-link')?.setAttribute('href', '');
  await expect.poll(() => part.getAttribute('href')).toBe('');
  await expect.element(page.getByRole('link', { name: 'Catalog contract' })).toBeVisible();
});

it('S3 shows keyboard focus under reduced motion and follows the destination with Enter', async () => {
  const macWebKit = server.browser === 'webkit' && server.platform === 'darwin';
  const startMarkup = macWebKit
    ? '<input aria-label="Start">'
    : '<button tabindex="0">Start</button>';
  fixture.innerHTML =
    startMarkup +
    '<ki-link href="#link-keyboard" underline="hover">Catalog contract</ki-link>' +
    '<section id="link-keyboard">Catalog</section>';
  const part = await anchor();
  const url = location.href;
  await media.emulateReducedMotion('reduce');
  try {
    await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(true);
    fixture.querySelector<HTMLElement>('input, button')?.focus();
    if (macWebKit) {
      // macOS WebKit can skip native links on Tab. Transfer visible focus
      // from a text input, then test the real anchor's ring and activation.
      part.focus();
    } else {
      await userEvent.keyboard('{Tab}');
    }
    expect(document.activeElement).toBe(fixture.querySelector('ki-link'));
    expect(fixture.querySelector('ki-link')?.shadowRoot?.activeElement).toBe(part);
    expect(part.matches(':focus-visible')).toBe(true);

    const paint = getComputedStyle(part);
    expect(paint.outlineStyle).toBe('solid');
    expect(Number.parseFloat(paint.outlineWidth)).toBeGreaterThan(0);
    expect(paint.textDecorationLine).toBe('underline');
    expect(part.getAnimations()).toEqual([]);

    await userEvent.keyboard('{Enter}');
    await expect.poll(() => location.hash).toBe('#link-keyboard');
  } finally {
    history.replaceState(history.state, '', url);
    await media.emulateReducedMotion(null);
  }
});

it('S4 exposes slotted text as the link name and passes axe', async () => {
  fixture.innerHTML =
    '<p>Read the <ki-link href="/docs/catalog">catalog <strong>contract</strong></ki-link>.</p>' +
    '<p>Browse the <ki-link href="https://example.com" external>source</ki-link>.</p>';
  await expect
    .element(page.getByRole('link', { name: 'catalog contract', exact: true }))
    .toBeVisible();
  await expectAccessible(fixture);
});

it('S5 keeps external settings secure and announces the new tab in the accessible name', async () => {
  fixture.innerHTML =
    '<ki-link href="https://example.com" target="_self" rel="help" external>Source</ki-link>';
  const part = await anchor();
  expect(part.getAttribute('target')).toBe('_blank');
  expect(part.relList.contains('noopener')).toBe(true);
  expect(part.relList.contains('help')).toBe(true);
  const link = page.getByRole('link', { name: 'Source (opens in a new tab)', exact: true });
  await expect.element(link).toBeVisible();
  const icon = part.querySelector('svg');
  expect(icon?.getAttribute('aria-hidden')).toBe('true');
  expect(icon?.getBoundingClientRect().width).toBeGreaterThan(0);
  await expect.element(page.getByRole('img')).not.toBeInTheDocument();

  fixture
    .querySelector('ki-link')
    ?.setAttribute('external-label', '(se abre en una pestaña nueva)');
  await expect
    .element(page.getByRole('link', { name: 'Source (se abre en una pestaña nueva)', exact: true }))
    .toBeVisible();

  fixture.querySelector('ki-link')?.removeAttribute('external');
  await expect.element(page.getByRole('link', { name: 'Source', exact: true })).toBeVisible();
  expect(part.getAttribute('target')).toBe('_self');
  expect(part.getAttribute('rel')).toBe('help');
});

it('S5 places the external marker after the link text in RTL', async () => {
  fixture.innerHTML =
    '<p dir="rtl"><ki-link href="https://example.com" external><span>المصدر</span></ki-link></p>';
  const part = await anchor();
  expect(getComputedStyle(part).direction).toBe('rtl');
  const label = fixture.querySelector('ki-link span');
  const icon = part.querySelector('svg');
  if (label === null || icon === null) throw new Error('Missing external link label or marker');
  expect(icon.getBoundingClientRect().right).toBeLessThanOrEqual(
    label.getBoundingClientRect().left,
  );
});

it('S6 underlines running text and inherits font size and weight while wrapping', async () => {
  fixture.innerHTML =
    '<p style="font-size: 21px; font-weight: 650; inline-size: 9em;">Read the ' +
    '<ki-link href="/docs/catalog">catalog contract and other documentation</ki-link>.</p>';
  const part = await anchor();
  const paint = getComputedStyle(part);
  expect(paint.textDecorationLine).toBe('underline');
  expect(paint.fontSize).toBe('21px');
  expect(paint.fontWeight).toBe('650');
  expect(part.getClientRects().length).toBeGreaterThan(1);
});

it('S7 reveals a standalone underline on a hover-capable pointer', async (context) => {
  if (!matchMedia('(hover: hover)').matches) markBrowserNotApplicable(context, 'requires-hover');
  fixture.innerHTML =
    '<ki-link href="/changelog" underline="hover" variant="neutral">Changelog</ki-link>';
  const part = await anchor();
  expect(getComputedStyle(part).textDecorationLine).toBe('none');

  await page.getByRole('link', { name: 'Changelog' }).hover();
  await expect.poll(() => getComputedStyle(part).textDecorationLine).toBe('underline');
  expect(Number.parseFloat(getComputedStyle(part).textDecorationThickness)).toBe(2);
});

it('S8 resolves both foregrounds from the semantic ink tokens', async () => {
  fixture.innerHTML =
    '<ki-link href="/docs/catalog">Catalog</ki-link>' +
    '<ki-link href="/changelog" variant="neutral">Changelog</ki-link>';
  const primary = await anchor('ki-link[href="/docs/catalog"]');
  const neutral = await anchor('ki-link[variant="neutral"]');

  // The stylesheet declares the alias on the theme root. Override the
  // semantic tokens at that same boundary, then let the links inherit.
  const theme = document.documentElement;
  theme.style.setProperty('--ki-text-primary-high-em', 'rgb(32, 72, 87)');
  theme.style.setProperty('--ki-text-high-em', 'rgb(33, 44, 55)');
  try {
    expect(getComputedStyle(primary).color).toBe('rgb(32, 72, 87)');
    expect(getComputedStyle(neutral).color).toBe('rgb(33, 44, 55)');
  } finally {
    theme.style.removeProperty('--ki-text-primary-high-em');
    theme.style.removeProperty('--ki-text-high-em');
  }
});

it('S11 sizes and spaces the trailing glyph before the external indicator', async () => {
  await media.emulateReducedMotion('reduce');
  try {
    fixture.innerHTML = `<ki-link href="/catalog" external><span>Catalog</span><ki-icon slot="end" name="arrow-right"></ki-icon></ki-link>`;
    const part = await anchor();
    const host = fixture.querySelector<HTMLElement>('ki-link');
    const icon = host?.querySelector('ki-icon');
    const label = host?.querySelector('span');
    const external = part.querySelector('svg');
    if (!host || !icon || !label || !external) throw new Error('Missing link content');
    host.style.setProperty('--ki-link-icon-gap', '14px');
    host.style.setProperty('--ki-link-icon-size', '26px');
    await expect
      .poll(() => icon.shadowRoot?.querySelector('svg')?.getBoundingClientRect().width)
      .toBe(26);
    expect(getComputedStyle(icon).marginInlineStart).toBe('14px');
    const labelGap = icon.getBoundingClientRect().left - label.getBoundingClientRect().right;
    if (server.browser === 'webkit') {
      // WebKit reports where a text run ends at a finer step than its 1/64px
      // layout unit, and places the glyph box after it on that unit: the gap
      // after the label reads up to one unit short (13.992 with the Linux
      // fonts, and with "Catalogue" on macOS). Gaps between boxes stay exact.
      expect(Math.abs(labelGap - 14)).toBeLessThanOrEqual(1 / 64);
    } else {
      expect(labelGap).toBeCloseTo(14);
    }
    expect(external.getBoundingClientRect().left - icon.getBoundingClientRect().right).toBeCloseTo(
      14,
    );
    await expect
      .element(page.getByRole('link', { name: 'Catalog (opens in a new tab)', exact: true }))
      .toBeVisible();
  } finally {
    await media.emulateReducedMotion(null);
  }
});

it.each([
  ['primary', '--ki-link-fg', '--ki-link-hover-fg'],
  ['neutral', '--ki-link-neutral-fg', '--ki-link-neutral-hover-fg'],
])(
  'S12 themes the %s hover ink and weight independently of the resting ink',
  async (variant, restingToken, hoverToken) => {
    await media.emulateReducedMotion('reduce');
    try {
      fixture.innerHTML = `<p style="font-weight: 700">Read the <ki-link href="/catalog" variant="${variant}">Catalog</ki-link>.</p>`;
      const part = await anchor();
      const host = fixture.querySelector<HTMLElement>('ki-link');
      const link = page.getByRole('link', { name: 'Catalog' });
      expect(getComputedStyle(part).fontWeight).toBe('700');
      const rest = 'rgb(31, 74, 53)';
      host?.style.setProperty(restingToken, rest);
      await link.hover();
      expect(getComputedStyle(part).color).toBe(rest);

      host?.style.setProperty('--ki-link-font-weight', '500');
      host?.style.setProperty(hoverToken, 'rgb(11, 70, 120)');
      expect(getComputedStyle(part).fontWeight).toBe('500');
      expect(getComputedStyle(part).color).toBe('rgb(11, 70, 120)');

      await parkPointer();
      expect(getComputedStyle(part).color).toBe(rest);
    } finally {
      await media.emulateReducedMotion(null);
    }
  },
);

it('S13 follows a styled native link with JavaScript disabled', async () => {
  expect(await nativeLinkCommands.followScriptFreeLink()).toEqual({
    registered: false,
    color: 'rgb(10, 20, 30)',
    underline: 'underline',
    thickness: '2px',
    offset: '3px',
  });
});

it('S14 follows the authored destination with only the authored attributes and content', async () => {
  fixture.innerHTML = `<ki-link href="#wrong" target="other" rel="alternate" download="wrong" external external-label="Wrong announcement">
    <a href="#native-catalog" target="_self" rel="help">Catalog <strong>contract</strong><span aria-hidden="true"> &#8599;</span></a>
    <span slot="end">Wrong trailing content</span>
  </ki-link><section id="native-catalog">Catalog</section>`;
  const host = fixture.querySelector('ki-link');
  const native = fixture.querySelector('ki-link > a');
  await expect.poll(() => native?.assignedSlot).toBeInstanceOf(HTMLSlotElement);
  expect(native?.assignedSlot?.getRootNode()).toBe(host?.shadowRoot);
  expect(host?.shadowRoot?.querySelector('a, [name="end"], svg')).toBeNull();
  expect(native?.getAttribute('target')).toBe('_self');
  expect(native?.getAttribute('rel')).toBe('help');
  expect(native?.hasAttribute('download')).toBe(false);
  expect(Array.from(document.links)).toContain(native);

  const url = location.href;
  try {
    await page.getByRole('link', { name: 'Catalog contract', exact: true }).click();
    await expect.poll(() => location.hash).toBe('#native-catalog');
  } finally {
    history.replaceState(history.state, '', url);
  }
});

it('S15 gives the authored anchor one visible keyboard stop', async () => {
  fixture.innerHTML = `<input aria-label="Before link">
    <ki-link href="#wrong"><a href="#catalog">Catalog contract</a></ki-link>
    <input aria-label="After link">`;
  const native = fixture.querySelector('ki-link > a');
  await expect.poll(() => native?.assignedSlot).toBeInstanceOf(HTMLSlotElement);
  fixture.querySelector<HTMLInputElement>('[aria-label="Before link"]')?.focus();
  const tab =
    server.browser === 'webkit' && server.platform === 'darwin' ? '{Alt>}{Tab}{/Alt}' : '{Tab}';
  await userEvent.keyboard(tab);
  expect(document.activeElement).toBe(native);
  expect(native?.matches(':focus-visible')).toBe(true);
  await userEvent.keyboard(tab);
  expect(document.activeElement).toBe(fixture.querySelector('[aria-label="After link"]'));
});

it.for(['light', 'dark', 'more contrast'])(
  'S16 exposes one named native link and passes axe in %s',
  async (mode, context) => {
    const root = document.documentElement;
    const scheme = root.getAttribute('data-ki-color-scheme');
    await media.emulateReducedMotion('reduce');
    try {
      root.setAttribute('data-ki-color-scheme', mode === 'dark' ? 'dark' : 'light');
      if (mode === 'more contrast') {
        if (!(await media.emulateContrast('more')))
          markBrowserNotApplicable(context, 'prefers-contrast');
        await expect.poll(() => matchMedia('(prefers-contrast: more)').matches).toBe(true);
      }
      fixture.innerHTML =
        '<p>Read the <ki-link id="native-link" href="#wrong"><a href="/docs/catalog">Catalog <strong>contract</strong></a></ki-link>.</p>';
      await expect
        .poll(() => fixture.querySelector('a')?.assignedSlot)
        .toBeInstanceOf(HTMLSlotElement);
      const tree = await nativeLinkCommands.ariaSnapshot('#native-link');
      expect(tree.match(/^\s*- link\b/gmu)).toHaveLength(1);
      expect(tree).toContain('link "Catalog contract"');
      await expect
        .element(page.getByRole('link', { name: 'Catalog contract', exact: true }))
        .toBeVisible();
      await expectAccessible(fixture);
    } finally {
      if (scheme === null) root.removeAttribute('data-ki-color-scheme');
      else root.setAttribute('data-ki-color-scheme', scheme);
      await media.emulateContrast(null);
      await media.emulateReducedMotion(null);
    }
  },
);

function linkPaint(link: HTMLElement) {
  const style = getComputedStyle(link);
  return {
    color: style.color,
    background: style.backgroundColor,
    fontWeight: style.fontWeight,
    fontFamily: style.fontFamily,
    underline: style.textDecorationLine,
    thickness: style.textDecorationThickness,
    offset: style.textUnderlineOffset,
    outline: style.outlineStyle,
    outlineColor: style.outlineColor,
    outlineWidth: style.outlineWidth,
    outlineOffset: style.outlineOffset,
  };
}

it.for([
  ['onmars', 'primary'],
  ['onmars', 'neutral'],
  ['material3', 'primary'],
  ['material3', 'neutral'],
] as const)('S17 matches attribute link paint in %j', async ([theme, variant], context) => {
  if (!matchMedia('(hover: hover)').matches) markBrowserNotApplicable(context, 'requires-hover');
  await media.emulateReducedMotion('reduce');
  try {
    fixture.innerHTML = `<div data-ki-theme="${theme}" style="--ki-link-hover-fg: rgb(24, 80, 112); --ki-link-neutral-hover-fg: rgb(24, 80, 112); --ki-link-font-weight: 650">
      <input aria-label="Start">
      <ki-link href="#catalog" variant="${variant}" underline="hover">Attribute link</ki-link>
      <ki-link variant="${variant}" underline="hover"><a href="#catalog">Native link</a></ki-link>
    </div>`;
    const native = fixture.querySelector<HTMLAnchorElement>('ki-link > a');
    if (!native) throw new Error('Missing authored anchor');
    const internal = await anchor();
    await expect.poll(() => native.assignedSlot).toBeInstanceOf(HTMLSlotElement);
    const resting = linkPaint(internal);
    expect(linkPaint(native)).toEqual(resting);
    expect(resting.fontWeight).toBe('650');
    expect(resting.underline).toBe('none');

    await page.getByRole('link', { name: 'Attribute link' }).hover();
    const hovered = linkPaint(internal);
    expect(hovered.color).toBe('rgb(24, 80, 112)');
    expect(hovered.underline).toBe('underline');
    await page.getByRole('link', { name: 'Native link' }).hover();
    expect(linkPaint(native)).toEqual(hovered);

    await parkPointer();
    fixture.querySelector('input')?.focus();
    internal.focus();
    const focused = linkPaint(internal);
    expect(focused.outline).toBe('solid');
    expect(Number.parseFloat(focused.outlineWidth)).toBeGreaterThan(0);
    expect(focused.underline).toBe('underline');
    native.focus();
    expect(linkPaint(native)).toEqual(focused);

    await media.emulateForcedColors('active');
    if (server.browser === 'chromium') {
      await expect.poll(() => matchMedia('(forced-colors: active)').matches).toBe(true);
    }
    if (matchMedia('(forced-colors: active)').matches) {
      const themed = fixture.querySelector<HTMLElement>('[data-ki-theme]');
      // Reveal the stylesheet's color choice rather than the UA's automatic
      // LinkText substitution, which would mask a specificity regression.
      themed?.style.setProperty('forced-color-adjust', 'none');
      const linkText = document.createElement('span');
      linkText.style.color = 'LinkText';
      themed?.append(linkText);
      const systemInk = getComputedStyle(linkText).color;
      fixture.querySelector('input')?.focus();
      await page.getByRole('link', { name: 'Attribute link' }).hover();
      const forcedHover = linkPaint(internal);
      expect(forcedHover.color).toBe(systemInk);
      await page.getByRole('link', { name: 'Native link' }).hover();
      expect(linkPaint(native)).toEqual(forcedHover);
    }
  } finally {
    await media.emulateForcedColors(null);
    await media.emulateReducedMotion(null);
  }
});

it('S18 switches when a direct child gains or loses href and when it is removed', async () => {
  fixture.innerHTML = '<ki-link href="#attribute"><span>Attribute link</span></ki-link>';
  const host = fixture.querySelector('ki-link');
  const native = document.createElement('a');
  native.textContent = 'Native link';
  await anchor();
  host?.append(native);
  native.href = '#native';
  const link = page.getByRole('link', { name: /Native link/u });
  await expect.element(link).toBeVisible();
  await expect.poll(() => host?.shadowRoot?.querySelector('a')).toBeNull();
  native.removeAttribute('href');
  await expect.poll(() => host?.shadowRoot?.querySelector('a')?.hash).toBe('#attribute');
  native.href = '#native';
  await expect.poll(() => host?.shadowRoot?.querySelector('a')).toBeNull();
  native.remove();
  await expect
    .element(page.getByRole('link', { name: 'Attribute link', exact: true }))
    .toBeVisible();
  await anchor();
});

it('gives a ki-icon inside an authored anchor the same size and gap as the end slot', async () => {
  await media.emulateReducedMotion('reduce');
  try {
    fixture.innerHTML = `<div style="--ki-link-icon-size: 20px; --ki-link-icon-gap: 6px">
      <ki-link href="#catalog">Catalog <ki-icon slot="end" name="arrow-right"></ki-icon></ki-link>
      <ki-link><a href="#catalog">Catalog <ki-icon name="arrow-right"></ki-icon></a></ki-link>
    </div>`;
    const authored = fixture.querySelector('ki-link > a > ki-icon');
    const end = fixture.querySelector('ki-link > ki-icon');
    const ink = (icon: typeof authored) => ({
      width: icon?.shadowRoot?.querySelector('svg')?.getBoundingClientRect().width,
      gap: icon && getComputedStyle(icon).marginInlineStart,
      alignment: icon && getComputedStyle(icon).verticalAlign,
    });
    await expect.poll(() => ink(end)).toEqual({ width: 20, gap: '6px', alignment: 'middle' });
    await expect.poll(() => ink(authored)).toEqual(ink(end));
  } finally {
    await media.emulateReducedMotion(null);
  }
});
