// @spec:172-anchor-button-classes
import anchorButtonCss from '@kimen/tokens/css/anchor-button.css?raw';
import coreCss from '@kimen/tokens/css/core?raw';
import buttonTokensCss from '@kimen/tokens/css/ki-button?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { commands, server, userEvent } from 'vitest/browser';
import { defineCustomElement as defineKiButton } from '../dist/components/ki-button.js';
import { defineCustomElement as defineKiIcon } from '../dist/components/ki-icon.js';
import '../icons/arrow-right.js';
import { expectAccessible, parkPointer } from './axe';
import { buttonSizes, buttonVariants } from './visual/fixtures';
import { mediaPreferencePollOptions } from './media-preference';
import { contrast as contrastRatio, over, parseColor } from './modes';

const browserCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateForcedColors: (value: 'active' | null) => Promise<void>;
  emulateReducedMotion: (value: 'no-preference' | 'reduce' | null) => Promise<void>;
  nativeAnchorWithoutJavaScript: (css: string) => Promise<{
    appearance: [display: string, decoration: string, fill: string];
    destination: string;
  }>;
  setMousePressed: (selector: string | null) => Promise<void>;
};

const staticCss = [coreCss, buttonTokensCss, anchorButtonCss].join('\n');
const stylesheet = document.createElement('style');
stylesheet.textContent = [staticCss, material3Css].join('\n');
const variants = [...buttonVariants, 'outline'] as const;
const tones = ['neutral', 'success', 'danger'] as const;
const label = 'Start with your agents';

const contexts = ['onmars', 'material3'].flatMap((theme) =>
  ['light', 'dark'].flatMap((scheme) =>
    ['default', 'more'].map((contrast) => ({ theme, scheme, contrast })),
  ),
);

beforeAll(() => {
  defineKiButton();
  defineKiIcon();
  document.head.append(stylesheet);
});

afterEach(async () => {
  document.body.replaceChildren();
  history.replaceState(null, '', `${location.pathname}${location.search}`);
  await parkPointer();
});

afterAll(() => {
  stylesheet.remove();
});

function region(theme = 'onmars', scheme = 'light', contrast = 'default'): HTMLElement {
  const element = document.createElement('main');
  element.dataset.kiTheme = theme;
  element.dataset.kiColorScheme = scheme;
  element.dataset.kiContrast = contrast;
  element.style.backgroundColor = 'var(--ki-surface-s0)';
  document.body.append(element);
  return element;
}

function anchor(): HTMLAnchorElement {
  const link = document.createElement('a');
  link.id = 'native-cta';
  link.href = '#anchor-destination';
  link.dataset.kiButton = 'primary';
  link.textContent = label;
  return link;
}

function makeTabbableInMacWebKit(...controls: HTMLElement[]): void {
  if (server.browser === 'webkit' && server.platform === 'darwin') {
    for (const control of controls) control.tabIndex = 0;
  }
}

async function mount(
  container: HTMLElement,
  variant: (typeof variants)[number],
  size?: (typeof buttonSizes)[number],
  tone?: (typeof tones)[number],
  icon?: 'svg' | 'ki-icon',
) {
  const native = anchor();
  const reference = document.createElement('ki-button');
  reference.id = 'reference-cta';
  reference.setAttribute('href', native.getAttribute('href') ?? '');
  reference.setAttribute('variant', variant);
  native.dataset.kiButton = variant;
  if (size !== undefined) {
    native.dataset.kiSize = size;
    reference.setAttribute('size', size);
  }
  if (tone !== undefined) {
    native.dataset.kiTone = tone;
    reference.setAttribute('tone', tone);
  }

  const nativeLabel = document.createTextNode(label);
  const referenceLabel = document.createTextNode(label);
  native.replaceChildren(nativeLabel);
  reference.append(referenceLabel);
  if (icon !== undefined) {
    const leading =
      icon === 'svg'
        ? document.createElementNS('http://www.w3.org/2000/svg', 'svg')
        : document.createElement('ki-icon');
    leading.setAttribute('aria-hidden', 'true');
    if (icon === 'ki-icon') {
      leading.setAttribute('name', 'arrow-right');
      leading.setAttribute('size', 'lg');
    }
    const slotted = leading.cloneNode() as Element;
    slotted.setAttribute('slot', 'start');
    const wrapper = document.createElement('span');
    wrapper.append(nativeLabel);
    native.append(leading, wrapper);
    reference.prepend(slotted);
  }

  container.replaceChildren(native, document.createElement('br'), reference);
  await expect.poll(() => reference.shadowRoot?.querySelector('[part="button"]')).not.toBeNull();
  const control = reference.shadowRoot?.querySelector<HTMLAnchorElement>('a[part="button"]');
  if (!control) throw new Error('Expected a ki-button link');
  return { native, nativeLabel, reference, referenceLabel, control };
}

async function reduceMotion(container: HTMLElement): Promise<void> {
  // WebKit re-evaluates shadow-root media queries for roots already mounted.
  const { control } = await mount(container, 'primary');
  await browserCommands.emulateReducedMotion('reduce');
  await expect
    .poll(() => getComputedStyle(control).transitionDuration, mediaPreferencePollOptions)
    .toBe('0s');
}

const paintProperties = [
  'background-color',
  'background-image',
  'border-block-start-color',
  'border-block-end-color',
  'border-inline-start-color',
  'border-inline-end-color',
  'border-block-start-width',
  'border-start-start-radius',
  'border-start-end-radius',
  'border-end-start-radius',
  'border-end-end-radius',
  'box-shadow',
  'color',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
  'outline-color',
  'outline-style',
  'outline-width',
  'outline-offset',
  'transform',
];

function paint(control: HTMLElement): string[] {
  const style = getComputedStyle(control);
  return paintProperties.map((property) => style.getPropertyValue(property));
}

function textBox(text: Text): DOMRect {
  const range = document.createRange();
  range.selectNodeContents(text);
  return range.getBoundingClientRect();
}

function expectGeometry(pair: Awaited<ReturnType<typeof mount>>) {
  const nativeBox = pair.native.getBoundingClientRect();
  const controlBox = pair.control.getBoundingClientRect();
  const nativeText = textBox(pair.nativeLabel);
  const controlText = textBox(pair.referenceLabel);
  expect(nativeBox.width).toBeCloseTo(controlBox.width, 1);
  expect(nativeBox.height).toBeCloseTo(controlBox.height, 1);
  expect(nativeText.left - nativeBox.left).toBeCloseTo(controlText.left - controlBox.left, 1);
  expect(nativeBox.right - nativeText.right).toBeCloseTo(controlBox.right - controlText.right, 1);
  expect(nativeText.top - nativeBox.top).toBeCloseTo(controlText.top - controlBox.top, 1);

  const nativeIcon = pair.native.querySelector('svg, ki-icon');
  const referenceIcon = pair.reference.querySelector('svg, ki-icon');
  if (nativeIcon && referenceIcon) {
    const actual = nativeIcon.getBoundingClientRect();
    const expected = referenceIcon.getBoundingClientRect();
    expect(actual.width).toBeCloseTo(expected.width, 1);
    expect(actual.height).toBeCloseTo(expected.height, 1);
    expect(nativeText.left - actual.right).toBeCloseTo(controlText.left - expected.right, 1);
  }
}

async function whilePressed(selector: string, read: () => void | Promise<void>) {
  try {
    await browserCommands.setMousePressed(selector);
    await read();
  } finally {
    await browserCommands.setMousePressed(null);
    await parkPointer();
    if (document.activeElement instanceof HTMLElement) document.activeElement.blur();
  }
}

it('S1 paints and follows a native destination with JavaScript disabled', async () => {
  const { appearance, destination } =
    await browserCommands.nativeAnchorWithoutJavaScript(staticCss);
  expect(appearance[0]).toBe('inline-flex');
  expect(appearance[1]).toBe('none');
  expect(appearance[2]).not.toBe('rgba(0, 0, 0, 0)');
  expect(destination).toBe('#start');
});

it('S2 has one tab stop and follows the destination on Enter', async () => {
  const container = region();
  const before = anchor();
  const after = anchor();
  before.id = 'before';
  after.id = 'after';
  const native = anchor();
  const destination = document.createElement('h1');
  destination.id = 'anchor-destination';
  destination.textContent = 'Get started';
  container.append(before, native, after, destination);

  makeTabbableInMacWebKit(before, native, after);
  before.focus();
  await userEvent.tab();
  expect(document.activeElement).toBe(native);
  await userEvent.tab();
  expect(document.activeElement).toBe(after);
  await userEvent.tab({ shift: true });
  expect(document.activeElement).toBe(native);
  await userEvent.keyboard('{Enter}');
  expect(location.hash).toBe('#anchor-destination');
});

it('S3 exposes a named link with decorative content and passes axe', async () => {
  const container = region();
  const { native } = await mount(container, 'primary', 'lg', undefined, 'svg');
  native.querySelector('svg')?.setAttribute('viewBox', '0 0 24 24');
  expect(await browserCommands.ariaSnapshot('#native-cta')).toContain(`link "${label}"`);
  await expectAccessible(native);
});

it.each(contexts)(
  'S4 S6 matches dimensions and paint in $theme / $scheme / $contrast',
  { timeout: 15_000 },
  async ({ theme, scheme, contrast }) => {
    const container = region(theme, scheme, contrast);
    try {
      await reduceMotion(container);
      await parkPointer();
      for (const variant of variants) {
        for (const size of buttonSizes) {
          const pair = await mount(container, variant, size);
          expect(paint(pair.native), `${variant}/${size}`).toEqual(paint(pair.control));
          expectGeometry(pair);
        }
        for (const tone of tones) {
          const pair = await mount(container, variant, undefined, tone, 'svg');
          expect(paint(pair.native), `${variant}/${tone}`).toEqual(paint(pair.control));
          expectGeometry(pair);
        }
      }
    } finally {
      await browserCommands.emulateReducedMotion(null);
    }
  },
);

it('S4 S6 matches a ki-icon and responds to regional button token overrides', async () => {
  const container = region();
  container.style.setProperty('--ki-button-primary-neutral-rest-bg', 'rgb(10, 120, 60)');
  container.style.setProperty('--ki-button-md-radius', '3px');
  container.style.setProperty('--ki-button-md-padding-inline', '20px');
  container.style.setProperty('--ki-button-md-icon-size', '13px');
  try {
    await reduceMotion(container);
    const pair = await mount(container, 'primary', undefined, undefined, 'ki-icon');
    expect(getComputedStyle(pair.native).backgroundColor).toBe('rgb(10, 120, 60)');
    expect(getComputedStyle(pair.native).borderStartStartRadius).toBe('3px');
    expect(paint(pair.native)).toEqual(paint(pair.control));
    expectGeometry(pair);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it.each(['compact', 'touch'])('S7 matches button heights in a %s region', async (density) => {
  const container = region();
  container.dataset.kiDensity = density;
  for (const size of buttonSizes) {
    const { native, control } = await mount(container, 'primary', size);
    expect(native.getBoundingClientRect().height, size).toBeCloseTo(
      control.getBoundingClientRect().height,
      1,
    );
  }
});

it('S7 extends a small touch link beyond its painted box', async () => {
  const container = region();
  container.dataset.kiDensity = 'touch';
  container.style.paddingBlockStart = '24px';
  const { native } = await mount(container, 'primary', 'xs');
  const { left, top, width, height } = native.getBoundingClientRect();
  const hitY = top + height / 2 - 21;
  expect(hitY).toBeLessThan(top);
  expect(document.elementFromPoint(left + width / 2, hitY)).toBe(native);
});

it.each(['', 'unknown'])('S9 uses the secondary appearance for variant "%s"', async (variant) => {
  const container = region();
  try {
    await reduceMotion(container);
    await parkPointer();
    const { native, control } = await mount(container, 'secondary');
    native.dataset.kiButton = variant;
    expect(paint(native)).toEqual(paint(control));
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it.each(contexts)(
  'S5 S6 matches focus, hover and pressed paint in $theme / $scheme / $contrast',
  { timeout: 20_000 },
  async ({ theme, scheme, contrast }) => {
    const container = region(theme, scheme, contrast);
    try {
      await reduceMotion(container);
      for (const variant of variants) {
        const { native, reference, control } = await mount(container, variant);
        const before = document.createElement('button');
        before.textContent = 'Before';
        native.before(before);
        makeTabbableInMacWebKit(native, control);
        before.focus();
        await userEvent.tab();
        expect(native.matches(':focus-visible')).toBe(true);
        const focus = paint(native);
        await userEvent.tab();
        expect(control.matches(':focus-visible')).toBe(true);
        expect(focus).toEqual(paint(control));
        reference.blur();
        control.blur();

        await userEvent.hover(native);
        expect(native.matches(':hover')).toBe(true);
        const hover = paint(native);
        await userEvent.hover(control);
        expect(native.matches(':hover')).toBe(false);
        expect(control.matches(':hover')).toBe(true);
        expect(hover).toEqual(paint(control));
        await parkPointer();

        let pressed: string[] = [];
        await whilePressed('#native-cta', () => {
          expect(native.matches(':active')).toBe(true);
          expect(getComputedStyle(native).transform).toBe('none');
          pressed = paint(native);
        });
        await whilePressed('#reference-cta [part="button"]', () => {
          expect(control.matches(':active')).toBe(true);
          expect(pressed).toEqual(paint(control));
        });
      }
    } finally {
      await browserCommands.emulateReducedMotion(null);
    }
  },
);

it
  .skipIf(!matchMedia('(hover: hover)').matches)
  .each(contexts.filter(({ theme }) => theme === 'onmars'))(
  'S5 S6 keeps quiet action labels readable on s4 in $scheme / $contrast',
  async ({ theme, scheme, contrast }) => {
    const container = region(theme, scheme, contrast);
    container.style.backgroundColor = 'var(--ki-surface-s4)';
    try {
      await reduceMotion(container);
      const backdrop = parseColor(getComputedStyle(container).backgroundColor);
      expect(backdrop.a).toBe(1);
      for (const [variant, tone] of [
        ['ghost', 'neutral'],
        ['ghost', 'success'],
        ['ghost', 'danger'],
        ['quaternary', 'success'],
        ['quaternary', 'danger'],
      ] as const) {
        const { native, control } = await mount(container, variant, 'md', tone);
        for (const action of [native, control]) {
          await userEvent.hover(action);
          expect(action.matches(':hover')).toBe(true);
          const style = getComputedStyle(action);
          const layer = parseColor(style.backgroundColor);
          expect(layer.a).toBeGreaterThan(0);
          expect(layer.a).toBeLessThan(1);
          const surface = over(layer, backdrop);
          const ratio = contrastRatio(over(parseColor(style.color), surface), surface);
          expect(
            ratio,
            `${action === native ? 'anchor' : 'ki-button'} ${variant}/${tone}`,
          ).toBeGreaterThanOrEqual(4.5);
        }
      }
    } finally {
      await browserCommands.emulateReducedMotion(null);
    }
  },
);

it('S5 scales to 0.98 when motion is permitted', async () => {
  const { native, control } = await mount(region(), 'primary');
  try {
    await browserCommands.emulateReducedMotion('no-preference');
    await whilePressed('#native-cta', async () => {
      await expect
        .poll(() => new DOMMatrix(getComputedStyle(native).transform).a, mediaPreferencePollOptions)
        .toBeCloseTo(0.98, 4);
    });
    await whilePressed('#reference-cta [part="button"]', async () => {
      await expect
        .poll(
          () => new DOMMatrix(getComputedStyle(control).transform).a,
          mediaPreferencePollOptions,
        )
        .toBeCloseTo(0.98, 4);
    });
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it.each(['onmars', 'material3'])('S8 follows button motion in %s', async (theme) => {
  const { native, control } = await mount(region(theme), 'primary');
  const transition = (element: HTMLElement) => {
    const { transitionDuration, transitionProperty, transitionTimingFunction } =
      getComputedStyle(element);
    return { transitionDuration, transitionProperty, transitionTimingFunction };
  };
  try {
    await browserCommands.emulateReducedMotion('no-preference');
    await expect
      .poll(() => transition(control).transitionDuration, mediaPreferencePollOptions)
      .not.toBe('0s');
    expect(transition(control).transitionProperty).toBe('background-color, box-shadow, transform');
    expect(transition(native)).toEqual(transition(control));

    await browserCommands.emulateReducedMotion('reduce');
    await expect
      .poll(() => transition(control).transitionDuration, mediaPreferencePollOptions)
      .toBe('0s');
    await expect
      .poll(() => transition(native).transitionDuration, mediaPreferencePollOptions)
      .toBe('0s');
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S5 S6 matches a native link button in forced colors', async () => {
  const container = region();
  try {
    await reduceMotion(container);
    await browserCommands.emulateForcedColors('active');
    const { native, control } = await mount(container, 'primary');
    expect(paint(native)).toEqual(paint(control));
    let pressed: string[] = [];
    await whilePressed('#native-cta', () => {
      pressed = paint(native);
    });
    await whilePressed('#reference-cta [part="button"]', () => {
      expect(pressed).toEqual(paint(control));
    });
  } finally {
    await browserCommands.emulateForcedColors(null);
    await browserCommands.emulateReducedMotion(null);
  }
});
