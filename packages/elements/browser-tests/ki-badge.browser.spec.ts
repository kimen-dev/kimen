import material3Css from '@kimen/tokens/css/material3?raw';
// @spec:010-ki-badge
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { defineCustomElement } from '../dist/components/ki-badge.js';
import { expectAccessible } from './axe';
import { hasVisibleShadow } from './contracts';
import { repaintedUnderForcedDark } from './color-scheme';

type KiBadgeElement = HTMLElement & { tone: string; size: string };

const STYLE_ID = 'ki-badge-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-badge-browser-material3-token-style';
const tones = ['neutral', 'success', 'danger', 'info', 'warning'] as const;

beforeAll(() => {
  defineCustomElement();
});

function ensureTokens(): void {
  if (document.getElementById(STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = STYLE_ID;
  style.textContent = tokensCss;
  document.head.appendChild(style);
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }
  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.appendChild(style);
}

function landmark(): HTMLElement {
  let main = document.querySelector('main');
  if (!main) {
    main = document.createElement('main');
    document.body.appendChild(main);
  }
  return main;
}

function cleanup(): void {
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
  for (const el of document.body.querySelectorAll('ki-badge, button')) {
    el.remove();
  }
}

async function mount(
  label: string,
  attributes: Partial<Record<'tone' | 'size', string>> = {},
): Promise<KiBadgeElement> {
  ensureTokens();
  const el = document.createElement('ki-badge') as KiBadgeElement;
  for (const [name, value] of Object.entries(attributes)) {
    el.setAttribute(name, value);
  }
  el.textContent = label;
  landmark().appendChild(el);
  await customElements.whenDefined('ki-badge');
  const deadline = Date.now() + 2000;
  while (!el.shadowRoot?.querySelector('[part="badge"]') && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return el;
}

function pillOf(el: KiBadgeElement): HTMLElement {
  const pill = el.shadowRoot?.querySelector<HTMLElement>('[part="badge"]');
  expect(pill).toBeTruthy();
  if (!pill) {
    throw new Error('ki-badge did not render its pill');
  }
  return pill;
}

/** Rect-based geometry must wait out the one-shot entrance pop (transform
 * scale animates the host under no-preference motion). */
async function motionSettled(el: Element): Promise<void> {
  const deadline = Date.now() + 2000;
  while (el.getAnimations({ subtree: true }).length > 0 && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

describe('ki-badge', () => {
  it('S1 renders the label as a one-line status pill with token metrics', async () => {
    cleanup();
    const el = await mount('Beta');
    const pill = pillOf(el);
    const computed = getComputedStyle(pill);

    expect(el.textContent).toBe('Beta');
    expect(computed.whiteSpace).toBe('nowrap');
    // The pill is a flex item (blockified); the inline formatting contract
    // lives on the host.
    expect(getComputedStyle(el).display).toBe('inline-flex');
  });

  it('S2 gives each tone a surface and ink pair no other tone shares', async () => {
    cleanup();
    const pairs: string[] = [];
    for (const tone of tones) {
      const el = await mount(tone, { tone });
      const computed = getComputedStyle(pillOf(el));
      pairs.push(`${computed.backgroundColor} / ${computed.color}`);
      el.remove();
    }

    expect(new Set(pairs).size, pairs.join('\n')).toBe(tones.length);
  });

  it('S3 renders unknown tone and size values with the default appearance', async () => {
    cleanup();
    const control = await mount('Control');
    const neutralBg = getComputedStyle(pillOf(control)).backgroundColor;
    const controlHeight = getComputedStyle(pillOf(control)).blockSize;

    const el = await mount('Odd', { tone: 'chartreuse', size: 'xl' });
    const computed = getComputedStyle(pillOf(el));
    expect(computed.backgroundColor).toBe(neutralBg);
    expect(computed.blockSize).toBe(controlHeight);
  });

  it('S4 never takes keyboard focus', async () => {
    cleanup();
    const before = document.createElement('button');
    before.tabIndex = 0;
    before.textContent = 'before';
    landmark().appendChild(before);
    const el = await mount('Static');
    const after = document.createElement('button');
    after.tabIndex = 0;
    after.textContent = 'after';
    landmark().appendChild(after);

    before.focus();
    await userEvent.keyboard('{Tab}');

    expect(document.activeElement).toBe(after);
    expect(el.contains(document.activeElement)).toBe(false);
  });

  it('S5 exposes its meaning to assistive technology as plain text', async () => {
    cleanup();
    // The approved Given: a success badge labeled "Active".
    await mount('Active', { tone: 'success' });

    await expect.element(page.getByText('Active')).toBeInTheDocument();
    const el = document.querySelector('ki-badge');
    expect(el?.getAttribute('role')).toBeNull();
    expect(el?.getAttribute('aria-label')).toBeNull();
  });

  // Review round 1 gate-gap pin: size must have an observable effect.
  it('S1 renders sm strictly smaller than md from the size tokens', async () => {
    cleanup();
    const md = await mount('Beta');
    const sm = await mount('Beta', { size: 'sm' });
    const mdHeight = Number.parseFloat(getComputedStyle(pillOf(md)).blockSize);
    const smHeight = Number.parseFloat(getComputedStyle(pillOf(sm)).blockSize);
    expect(smHeight).toBeLessThan(mdHeight);
  });

  it('S5 has zero axe violations across the tone matrix', async () => {
    cleanup();
    for (const tone of tones) {
      await mount(tone, { tone });
    }
    await motionSettled(landmark());
    await expectAccessible(document.body);
  });

  it('S7 honors a forced dark scheme: the pill surface repaints', async () => {
    cleanup();
    const el = await mount('Synced', { tone: 'success' });

    expect(await repaintedUnderForcedDark(el)).toContain('badge');
  });

  it('S6 restyles through material3 tokens alone without markup changes', async () => {
    cleanup();
    ensureTokens();
    const onmars = await mount('Beta', { tone: 'success' });
    const onmarsBorder = getComputedStyle(pillOf(onmars)).borderTopColor;
    const markup = onmars.outerHTML;
    onmars.remove();

    ensureMaterial3Tokens();
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    const el = await mount('Beta', { tone: 'success' });
    const computed = getComputedStyle(pillOf(el));

    expect(el.outerHTML).toBe(markup);
    // material3 deliberately keeps the success tint and differentiates via
    // the outline (badge.material3 tokens override border, radius, width).
    expect(computed.borderTopColor, 'material3 must restyle the outline').not.toBe(onmarsBorder);
  });

  it('S8 renders an empty badge without error and exposes no stray text', async () => {
    cleanup();
    const el = await mount('');
    expect(pillOf(el)).toBeTruthy();
    expect(el.textContent.trim()).toBe('');
    await motionSettled(el);
    await expectAccessible(document.body);
  });

  it('S1 keeps the MarsUI outer heights exact: md 28px and sm 24px, border included', async () => {
    cleanup();
    const md = await mount('Beta', { tone: 'neutral' });
    const sm = await mount('Beta', { tone: 'neutral', size: 'sm' });
    await motionSettled(md);
    await motionSettled(sm);

    // border-box: block-size IS the outer height, the neutral 1px bevel
    // never inflates the box (P1 regression: content-box rendered 30/26).
    expect(getComputedStyle(pillOf(md)).boxSizing).toBe('border-box');
    expect(pillOf(md).getBoundingClientRect().height).toBeCloseTo(28, 1);
    expect(pillOf(sm).getBoundingClientRect().height).toBeCloseTo(24, 1);
  });

  it('S2 gives the neutral type a flat surface and a 1px border', async () => {
    cleanup();
    const neutral = await mount('Neutral');
    const neutralStyle = getComputedStyle(pillOf(neutral));

    expect(neutralStyle.borderTopWidth).toBe('1px');
    expect(neutralStyle.borderTopColor).toBe(neutralStyle.borderBottomColor);
    expect(hasVisibleShadow(neutralStyle.boxShadow)).toBe(false);
    // #342 lets Calma disable the filter entirely.
    expect(neutralStyle.backdropFilter).toBe('none');

    // Tone tags carry width 0 and no effects in the default state.
    const success = await mount('Active', { tone: 'success' });
    const successStyle = getComputedStyle(pillOf(success));
    expect(successStyle.borderTopWidth).toBe('0px');
    expect(successStyle.boxShadow).toBe('none');
    expect(successStyle.backdropFilter).toBe('none');
  });
});

describe('badge review 0.15', () => {
  it.each(['md', 'sm', 'xs'])('truncates a long %s label inside its container', async (size) => {
    ensureTokens();
    const box = document.createElement('div');
    box.style.inlineSize = '200px';
    const badge = document.createElement('ki-badge');
    badge.size = size as 'md';
    badge.textContent = 'Waiting for the second reviewer to approve the release notes';
    box.append(badge);
    landmark().append(box);
    const pill = () => badge.shadowRoot?.querySelector<HTMLElement>('[part="badge"]');
    await expect.poll(pill).toBeTruthy();
    await expect.poll(() => pill()?.getBoundingClientRect().width).toBeLessThanOrEqual(200);
    const label = found(badge.shadowRoot?.querySelector('.label'));
    expect(getComputedStyle(label).textOverflow).toBe('ellipsis');
    expect(label.scrollWidth).toBeGreaterThan(label.clientWidth);
    const element = found(pill());
    expect(element.scrollHeight).toBeLessThanOrEqual(element.clientHeight);
    box.remove();
  });
});

/** The value a query found; a missing element fails the test. */
function found<T>(value: T | null | undefined): T {
  if (value == null) throw new Error('Expected the element to be rendered');
  return value;
}
