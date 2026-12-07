// @spec:002-ki-button
// @spec:022-ki-icon-button
import tokens from '@kimen/tokens/css?raw';
import material3 from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, userEvent } from 'vitest/browser';
import { defineCustomElement as defineButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineIconButton } from '../dist/components/ki-icon-button.js';
import { parkPointer } from './axe';

const tags = ['ki-button', 'ki-icon-button'] as const;
const variants = ['primary', 'secondary', 'tertiary', 'quaternary', 'ghost', 'outline'] as const;
const tones = ['neutral', 'success', 'danger'] as const;
const combinations = tags.flatMap((tag) =>
  variants.flatMap((variant) => tones.map((tone) => ({ tag, variant, tone }))),
);
const themes = ['onmars', 'material3'].flatMap((theme) =>
  ['light', 'dark'].map((scheme) => ({ theme, scheme })),
);
const matrix = themes.flatMap((context) => combinations.map((item) => ({ ...context, ...item })));
type Button = (typeof combinations)[number];
type State = 'rest' | 'hover' | 'pressed' | 'focus' | 'disabled' | 'selected';

const style = document.createElement('style');
const region = document.createElement('section');
const mouse = commands as unknown as {
  setMousePressed(selector: string | null): Promise<void>;
  emulateReducedMotion(value: 'no-preference' | null): Promise<void>;
};

beforeAll(() => {
  defineButton();
  defineIconButton();
  style.textContent = `${tokens}\n${material3}`;
  document.head.append(style);
  document.body.append(region);
});

afterEach(() => {
  region.replaceChildren();
});
afterAll(() => {
  region.remove();
  style.remove();
});

const token = (name: string) => `var(--ki-${name})`;

function tokenPaint({ tag, variant, tone }: Button, state: State) {
  const outline = variant === 'outline';
  const selected = state === 'selected';
  const selection = variant === 'tertiary' ? 'secondary' : variant;
  const palette =
    outline && state !== 'disabled'
      ? `${tag.slice(3)}-outline`
      : outline
        ? 'button-secondary-neutral'
        : `button-${variant}-${tone}`;
  const paint = {
    rest: 'rest',
    hover: 'hover',
    pressed: outline ? 'rest' : 'active',
    focus: 'rest',
    disabled: 'disabled',
    selected: 'selected',
  }[state];
  const cell = selected ? `${tag.slice(3)}-${selection}-selected` : `${palette}-${paint}`;
  const edge = selected && !outline ? 'outline-none' : `${cell}-border`;
  const bevel = variant === 'primary' || variant === 'secondary' || variant === 'tertiary';
  const shadow =
    state === 'focus'
      ? 'button-focus-ring-shadow'
      : selected || (outline && state !== 'disabled')
        ? 'elevation-none'
        : `button-${outline ? 'secondary' : variant}-${paint}-shadow`;
  const wash =
    (state === 'hover' || state === 'pressed') &&
    (variant === 'primary' || (bevel && tone === 'neutral'))
      ? token(
          `button-${state === 'pressed' && variant === 'tertiary' ? 'secondary' : variant}-${paint}-overlay`,
        )
      : null;
  const bottom =
    bevel && !selected && state !== 'disabled' ? `button-${variant}-rest-border-bottom` : edge;
  return {
    backgroundColor: token(`${cell}-bg`),
    backgroundImage: wash ? `linear-gradient(${wash}, ${wash})` : 'none',
    borderBlockStartColor: token(edge),
    borderInlineStartColor: token(edge),
    borderInlineEndColor: token(edge),
    borderBlockEndColor: token(bottom),
    boxShadow: token(shadow),
    color: token(`${cell}-fg`),
    outlineColor: state === 'focus' ? token('button-focus-ring-color') : 'transparent',
    transform:
      state === 'pressed'
        ? tag === 'ki-button'
          ? `scale(${token('motion-scale-pressed')})`
          : token('motion-transform-control-press')
        : 'none',
  } as const;
}

function assertPaint(control: HTMLElement, probe: HTMLElement, item: Button, state: State) {
  const expected = tokenPaint(item, state);
  Object.assign(probe.style, expected);
  const actual = getComputedStyle(control);
  const resolved = getComputedStyle(probe);
  for (const property of Object.keys(expected) as (keyof typeof expected)[]) {
    // An unfocused control can expose currentColor even though no ring is painted.
    if (property === 'outlineColor' && state !== 'focus') continue;
    expect(actual[property], `${state} ${property}`).toBe(resolved[property]);
  }
}

it.each(matrix)(
  '[002 S3 S27 S29 S36 S37] [022 S4 S22 S28 S29 S30] token paint for $tag $variant/$tone in $theme/$scheme',
  async ({ theme, scheme, ...item }) => {
    region.dataset.kiTheme = theme;
    region.dataset.kiColorScheme = scheme;
    const sentinel = document.createElement('button');
    const probe = document.createElement('span');
    probe.style.borderStyle = 'solid';
    probe.style.display = 'inline-block';
    const host = document.createElement(item.tag);
    host.id = 'paint-target';
    host.variant = item.variant;
    host.tone = item.tone;
    host.setAttribute('label', 'Sample');
    host.textContent = 'Sample';
    region.append(sentinel, host, probe);
    const part = () => host.shadowRoot?.querySelector<HTMLButtonElement>('[part="button"]');
    await expect.poll(part).toBeInstanceOf(HTMLButtonElement);
    const control = part();
    if (!control) throw new Error('Missing button part');
    control.style.transition = 'none';
    const glyph = control.querySelector<HTMLElement>('[part="icon"]');
    if (glyph) glyph.style.transition = 'none';

    await parkPointer();
    assertPaint(control, probe, item, 'rest');
    try {
      await mouse.emulateReducedMotion('no-preference');
      if (matchMedia('(hover: hover)').matches) {
        await userEvent.hover(control);
        assertPaint(control, probe, item, 'hover');
      }
      await mouse.setMousePressed('#paint-target [part="button"]');
      expect(control.matches(':active')).toBe(true);
      assertPaint(control, probe, item, 'pressed');
      if (glyph) {
        probe.style.transform = token('motion-transform-control-icon-press');
        expect(getComputedStyle(glyph).transform).toBe(getComputedStyle(probe).transform);
      }
    } finally {
      await mouse.setMousePressed(null);
      await mouse.emulateReducedMotion(null);
    }

    await parkPointer();
    sentinel.focus();
    await userEvent.tab();
    expect(control.matches(':focus-visible')).toBe(true);
    assertPaint(control, probe, item, 'focus');

    host.disabled = true;
    await expect.poll(() => control.disabled).toBe(true);
    // Engines drop the focus of a control that becomes disabled a frame later.
    await expect.poll(() => control.matches(':focus-visible')).toBe(false);
    assertPaint(control, probe, item, 'disabled');

    host.disabled = false;
    host.toggle = true;
    host.selected = true;
    await expect.poll(() => control.getAttribute('aria-pressed')).toBe('true');
    assertPaint(control, probe, item, 'selected');
  },
);
