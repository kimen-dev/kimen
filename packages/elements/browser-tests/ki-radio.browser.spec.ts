import { beforeAll, describe, expect, it } from 'vitest';

// @spec:007-ki-radio-group
// Option anatomy and label spacing within the radio-group contract.
import tokensCss from '@kimen/tokens/css?raw';
import { defineCustomElement } from '../dist/components/ki-radio.js';
import { expectAccessible } from './axe';
import { hasVisibleShadow } from './contracts';
import { partDisplayAtFirstRender } from './first-render';

type KiRadioElement = HTMLElement & { disabled: boolean; value: string };

const STYLE_ID = 'ki-radio-browser-token-style';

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
  document.head.append(style);
}

async function mount(label = 'Email'): Promise<KiRadioElement> {
  ensureTokens();
  let parent = document.querySelector('main');
  if (!parent) {
    parent = document.createElement('main');
    document.body.append(parent);
  }
  const el = document.createElement('ki-radio') as unknown as KiRadioElement;
  el.textContent = label;
  parent.appendChild(el);
  await customElements.whenDefined('ki-radio');
  const deadline = Date.now() + 2000;
  while (!el.shadowRoot?.hasChildNodes() && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
  return el;
}

describe('ki-radio in a real browser', () => {
  it('renders parts and a pointer target of at least 24 by 24 CSS pixels', async () => {
    document.body.replaceChildren();
    const el = await mount();
    const input = el.shadowRoot?.querySelector('input');
    const control = el.shadowRoot?.querySelector('[part="control"]');
    const label = el.shadowRoot?.querySelector('[part="label"]');

    expect(input).toBeInstanceOf(HTMLInputElement);
    expect(input?.hasAttribute('name')).toBe(false);
    expect(control).toBeInstanceOf(HTMLElement);
    expect(label).toBeInstanceOf(HTMLElement);
    const rect = input?.getBoundingClientRect();
    expect(rect?.width).toBeGreaterThanOrEqual(24);
    expect(rect?.height).toBeGreaterThanOrEqual(24);
    el.remove();
  });

  it('S32 collapses and restores spacing as the option label slot changes', async () => {
    document.body.replaceChildren();
    const el = await mount('   ');
    const label = el.shadowRoot?.querySelector('[part="label"]');
    const control = el.shadowRoot?.querySelector('[part="control"]');
    if (!label || !control) throw new Error('Missing radio parts');

    await expect.poll(() => getComputedStyle(label).display).toBe('none');
    const bareWidth = el.getBoundingClientRect().width;
    expect(bareWidth).toBeCloseTo(control.getBoundingClientRect().width);

    el.textContent = 'Email';
    await expect.poll(() => el.getBoundingClientRect().width).toBeGreaterThan(bareWidth);
    el.replaceChildren();
    await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(bareWidth);
    el.remove();
  });

  it('S32 lays out a slotted option label from the first render', async () => {
    document.body.replaceChildren();
    ensureTokens();
    const el = document.createElement('ki-radio');
    el.textContent = 'Email';
    const firstRender = partDisplayAtFirstRender(el, 'label');
    document.body.append(el);

    expect(await firstRender).not.toBe('none');
    el.remove();
  });

  it('S32 follows text edits to the option label slot', async () => {
    document.body.replaceChildren();
    const el = await mount(' ');
    const text = el.firstChild;
    const label = el.shadowRoot?.querySelector('[part="label"]');
    if (!(text instanceof Text) || !label) throw new Error('Missing radio label');
    await expect.poll(() => getComputedStyle(label).display).toBe('none');
    const bareWidth = el.getBoundingClientRect().width;

    // An in-place text update fires no slotchange.
    text.data = 'Email';
    await expect.poll(() => el.getBoundingClientRect().width).toBeGreaterThan(bareWidth);
    text.data = '';
    await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(bareWidth);
    el.remove();
  });

  it('draws a flat control with a shadow on the selected dot', async () => {
    document.body.replaceChildren();
    const el = await mount();
    const control = el.shadowRoot?.querySelector('[part="control"]');
    expect(control).toBeInstanceOf(HTMLElement);
    const style = getComputedStyle(control as HTMLElement);

    expect(hasVisibleShadow(style.boxShadow)).toBe(false);

    // Unselected rest: vertical Surface/Special gradient.
    expect(style.backgroundImage).toContain('linear-gradient');

    // Selected dot: Small_dark_shadow (0/2/3/-1.5 Elevation/shadow_dark).
    const dot = getComputedStyle(control as HTMLElement, '::before');
    expect(dot.boxShadow).toContain('0px 2px 3px -1.5px');
    el.remove();
  });

  it('has zero axe violations (Art. V floor)', async () => {
    document.body.replaceChildren();
    const el = await mount();
    await expectAccessible(document.body);
    el.remove();
  });
});
