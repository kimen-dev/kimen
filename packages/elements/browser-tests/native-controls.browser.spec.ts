// @spec:310-native-control-styles
import coreCss from '@kimen/tokens/css/core?raw';
import checkboxTokens from '@kimen/tokens/css/ki-checkbox?raw';
import chipTokens from '@kimen/tokens/css/ki-chip?raw';
import inputTokens from '@kimen/tokens/css/ki-input?raw';
import radioGroupTokens from '@kimen/tokens/css/ki-radio-group?raw';
import radioTokens from '@kimen/tokens/css/ki-radio?raw';
import selectTokens from '@kimen/tokens/css/ki-select?raw';
import switchTokens from '@kimen/tokens/css/ki-switch?raw';
import textareaTokens from '@kimen/tokens/css/ki-textarea?raw';
import { afterEach, expect, it } from 'vitest';
import { commands, page } from 'vitest/browser';
import { defineCustomElement as defineCheckbox } from '../dist/components/ki-checkbox.js';
import { defineCustomElement as defineChip } from '../dist/components/ki-chip.js';
import { defineCustomElement as defineInput } from '../dist/components/ki-input.js';
import { defineCustomElement as defineOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineRadioGroup } from '../dist/components/ki-radio-group.js';
import { defineCustomElement as defineRadio } from '../dist/components/ki-radio.js';
import { defineCustomElement as defineSelect } from '../dist/components/ki-select.js';
import { defineCustomElement as defineSwitch } from '../dist/components/ki-switch.js';
import { defineCustomElement as defineTextarea } from '../dist/components/ki-textarea.js';
import type { nativeControlsWithoutJavaScript } from '../scripts/native-controls-browser-command';
import { expectAccessible, parkPointer } from './axe';
import {
  alphaOf,
  paintContrast,
  textMeasurements,
  verifiesHtmlTextContrast,
  verifiesNativeSwitchMark,
} from './contracts';
import {
  autofillForm,
  nativeControlCss,
  nativeControlsForm,
  zoomedFilterChips,
} from './fixtures/native-controls';
import { markBrowserNotApplicable, requireForcedColorsQuery } from './suite-applicability';

const browserCommands = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateForcedColors: (mode: 'active' | null) => Promise<void>;
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
  setMousePressed: (selector: string | null) => Promise<void>;
  nativeControlsWithoutJavaScript: (
    css: string,
    markup: string,
    probe: Parameters<typeof nativeControlsWithoutJavaScript>[3],
  ) => ReturnType<typeof nativeControlsWithoutJavaScript>;
};
const staticCss = [
  coreCss,
  checkboxTokens,
  chipTokens,
  inputTokens,
  radioGroupTokens,
  radioTokens,
  selectTokens,
  switchTokens,
  textareaTokens,
  nativeControlCss,
].join('\n');
const themeOverlays = Object.entries(
  import.meta.glob<string>('../../tokens/dist/css/tokens.*.css', {
    eager: true,
    query: '?raw',
    import: 'default',
  }),
).map(([file, css]) => ({
  theme: file.slice(file.lastIndexOf('/tokens.') + '/tokens.'.length, -'.css'.length),
  css,
}));
const themes = ['onmars', ...themeOverlays.map(({ theme }) => theme)];
const stylesheet = document.createElement('style');
stylesheet.textContent = [staticCss, ...themeOverlays.map(({ css }) => css)].join('\n');
const themeCases = themes.flatMap((theme) =>
  ['light', 'dark'].flatMap((scheme) =>
    ['default', 'reduce-transparency', 'more'].map((contrast) => ({ theme, scheme, contrast })),
  ),
);
const fields = 'input[data-ki-input], textarea[data-ki-textarea], select[data-ki-select]';

function mount(markup = nativeControlsForm) {
  const region = document.createElement('main');
  region.lang = 'es';
  region.style.backgroundColor = 'var(--ki-surface-base)';
  region.style.color = 'var(--ki-text-high-em)';
  region.innerHTML = markup;
  document.head.append(stylesheet);
  document.body.append(region);
  return region;
}

function select(root: ParentNode, selector: string): HTMLElement {
  const element = root.querySelector<HTMLElement>(selector);
  if (!element) throw new Error(`Fixture is missing ${selector}`);
  return element;
}

function selectInput(root: ParentNode, selector: string): HTMLInputElement {
  const element = select(root, selector);
  if (!(element instanceof HTMLInputElement))
    throw new TypeError(`Expected an input at ${selector}`);
  return element;
}

function probe(action: Parameters<typeof browserCommands.nativeControlsWithoutJavaScript>[2]) {
  return browserCommands.nativeControlsWithoutJavaScript(staticCss, nativeControlsForm, action);
}

afterEach(async () => {
  document.body.replaceChildren();
  stylesheet.remove();
  await parkPointer();
});

it('S1 uses the field sizes on both kinds of select and on text editors', () => {
  const sizes = ['xs', 'sm', 'md', 'lg', 'xl'];
  const options = '<option selected>Text</option><option>Audio</option>';
  const region = mount(
    sizes
      .map(
        (size) => `
    <input data-ki-input type="email" data-ki-size="${size}">
    <textarea data-ki-textarea rows="2" data-ki-size="${size}"></textarea>
    <select data-ki-select data-ki-size="${size}">${options}</select>
    <select data-ki-select data-ki-size="${size}" multiple size="2">${options}</select>`,
      )
      .join(''),
  );
  for (const selector of ['input', 'textarea', 'select:not([multiple])', 'select[multiple]']) {
    const controls = Array.from(region.querySelectorAll(selector));
    const radii = controls.map((control) =>
      Number.parseFloat(getComputedStyle(control).borderStartStartRadius),
    );
    expect(radii.every((radius) => radius > 0)).toBe(true);
    expect(radii).toEqual([...radii].sort((a, b) => a - b));
    expect(radii[0]).toBeLessThan(radii.at(-1) ?? 0);
  }
  const dropdown = select(region, 'select:not([multiple])');
  expect(getComputedStyle(dropdown).appearance).toBe('none');
  dropdown.setAttribute('size', '2');
  expect(getComputedStyle(dropdown).appearance).toBe('auto');
  const listbox = getComputedStyle(select(region, 'select[multiple]'));
  expect(listbox.appearance).toBe('auto');
  expect(listbox.backgroundImage).toBe('none');
});

it.each([
  { theme: 'onmars', scheme: 'light', size: 'sm' },
  { theme: 'onmars', scheme: 'light', size: 'lg' },
  { theme: 'material3', scheme: 'light', size: 'lg' },
  { theme: 'material3', scheme: 'dark', size: 'lg' },
  ...themes.map((theme) => ({ theme, scheme: 'light', size: 'md' })),
])(
  'S1 $theme $scheme $size matches registered field paint and type',
  async ({ theme, scheme, size }) => {
    defineInput();
    defineOption();
    defineSelect();
    defineTextarea();
    const region = mount(`
    <input data-ki-input data-ki-size="${size}" value="Example">
    <ki-input size="${size}" label="Input" value="Example"></ki-input>
    <textarea data-ki-textarea data-ki-size="${size}" rows="2">Example</textarea>
    <ki-textarea size="${size}" label="Textarea" rows="2" value="Example"></ki-textarea>
    <select data-ki-select data-ki-size="${size}"><option value="example">Example</option></select>
    <select data-ki-select data-ki-size="${size}" multiple size="2">
      <option value="example" selected>Example</option>
      <option value="another">Another</option>
    </select>
    <ki-select size="${size}" label="Select" value="example">
      <ki-option value="example">Example</ki-option>
    </ki-select>`);
    setContrastContext(region, theme, scheme, 'default');
    const selectHost = select(region, 'ki-select');
    await expect
      .poll(() => selectHost.shadowRoot?.querySelector('[part="value"]')?.textContent.trim())
      .toBe('Example');
    for (const [nativeSelector, componentTag, textPart, paintPart] of [
      ['input', 'ki-input', 'input', 'field'],
      ['textarea', 'ki-textarea', 'textarea', 'field'],
      ['select:not([multiple])', 'ki-select', 'value', 'trigger'],
      ['select[multiple]', 'ki-select', 'value', 'trigger'],
    ] as const) {
      const host = select(region, componentTag);
      await expect
        .poll(() => Boolean(host.shadowRoot?.querySelector(`[part="${paintPart}"]`)))
        .toBe(true);
      const shadow = host.shadowRoot;
      if (!shadow) throw new Error(`Expected rendered ${componentTag}`);
      const native = select(region, nativeSelector);
      const nativePaint = getComputedStyle(native);
      const componentText = getComputedStyle(select(shadow, `[part="${textPart}"]`));
      const componentPaint = getComputedStyle(select(shadow, `[part="${paintPart}"]`));
      for (const property of ['font-family', 'font-size', 'font-weight', 'line-height', 'color']) {
        expect(nativePaint.getPropertyValue(property), `${nativeSelector} ${property}`).toBe(
          componentText.getPropertyValue(property),
        );
      }
      for (const property of [
        'background-color',
        'border-block-end-color',
        'border-start-start-radius',
      ]) {
        expect(nativePaint.getPropertyValue(property), `${nativeSelector} ${property}`).toBe(
          componentPaint.getPropertyValue(property),
        );
      }
      if (nativeSelector === 'select:not([multiple])') {
        expect(nativePaint.boxShadow).toBe(componentPaint.boxShadow);
        expect(nativePaint.paddingInlineStart).toBe(componentPaint.paddingInlineStart);
        expect(nativePaint.backgroundImage).toContain('linear-gradient');
        const indicator = getComputedStyle(select(shadow, '[part="indicator"]'));
        const endSpace = [
          componentPaint.paddingInlineEnd,
          componentPaint.columnGap,
          indicator.inlineSize,
        ].reduce((sum, length) => sum + Number.parseFloat(length), 0);
        expect(Number.parseFloat(nativePaint.paddingInlineEnd)).toBeCloseTo(endSpace, 1);
      }
    }
  },
);

it.each(['default', 'more'])(
  'S1 S8 paints native select elevation below the control in Material 3 light (%s contrast)',
  async (contrast) => {
    defineOption();
    defineSelect();
    const region = mount(`
      <div data-ki-field>
        <label for="shadow-location">Location</label>
        <select id="shadow-location" data-ki-select data-ki-size="lg">
          <option value="office">Office</option>
        </select>
      </div>
      <ki-select size="lg" label="Location" value="office">
        <ki-option value="office">Office</ki-option>
      </ki-select>`);
    setContrastContext(region, 'material3', 'light', contrast);
    Object.assign(region.style, {
      display: 'grid',
      inlineSize: '264px',
      padding: '24px',
      gap: '24px',
    });
    const component = select(region, 'ki-select');
    await expect
      .poll(() => Boolean(component.shadowRoot?.querySelector('[part="trigger"]')))
      .toBe(true);
    const shadow = component.shadowRoot;
    if (!shadow) throw new Error('Expected the registered select');
    const native = select(region, '#shadow-location');
    const trigger = select(shadow, '[part="trigger"]');
    await parkPointer();

    // Capture the surrounding surface so the outer shadow is inside the PNG.
    const png = new Image();
    png.src = `data:image/png;base64,${await page.screenshot({ element: region, save: false })}`;
    await png.decode();
    const canvas = document.createElement('canvas');
    canvas.width = png.naturalWidth;
    canvas.height = png.naturalHeight;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Cannot sample the select screenshot');
    context.drawImage(png, 0, 0);

    const origin = region.getBoundingClientRect();
    const scale = png.naturalWidth / origin.width;
    const shadowProfile = (control: HTMLElement) => {
      const box = control.getBoundingClientRect();
      const x = Math.floor((box.left + box.width / 2 - origin.left) * scale) - 4;
      const edge = box.bottom - origin.top;
      const meanRgb = (y: number) => {
        const { data } = context.getImageData(x, Math.ceil(y * scale), 8, 1);
        let sum = 0;
        for (let index = 0; index < data.length; index += 4) {
          sum += (data[index] ?? 0) + (data[index + 1] ?? 0) + (data[index + 2] ?? 0);
        }
        return sum / 24;
      };
      const surface = meanRgb(edge + 12);
      return [1, 2, 3].map((offset) => surface - meanRgb(edge + offset));
    };

    const reference = shadowProfile(trigger);
    const actual = shadowProfile(native);
    expect(reference[0], 'registered shadow on the surrounding surface').toBeGreaterThan(10);
    expect(actual[0], 'native shadow on the surrounding surface').toBeGreaterThan(10);
    for (const [index, strength] of actual.entries()) {
      expect(
        Math.abs(strength - (reference[index] ?? 0)),
        `shadow row ${String(index + 1)}`,
      ).toBeLessThanOrEqual(6);
    }
  },
);

it.each(themeCases.filter(({ contrast }) => contrast === 'default'))(
  'S1 $theme $scheme uses the registered selected-option paint with and without focus',
  async ({ theme, scheme }) => {
    defineOption();
    defineSelect();
    const region = mount(`${nativeControlsForm}
      <ki-select label="Formats" value="text">
        <ki-option value="text">Text</ki-option>
        <ki-option value="audio">Audio</ki-option>
      </ki-select>`);
    setContrastContext(region, theme, scheme, 'default');
    const component = select(region, 'ki-select');
    await expect
      .poll(() => Boolean(component.shadowRoot?.querySelector('[part="trigger"]')))
      .toBe(true);
    const shadow = component.shadowRoot;
    if (!shadow) throw new Error('Expected the registered select');
    select(shadow, '[part="trigger"]').click();
    const componentRow = '[part="option"][aria-selected="true"]';
    await expect.poll(() => Boolean(shadow.querySelector(componentRow))).toBe(true);
    const reference = getComputedStyle(select(shadow, componentRow));
    const fill = reference.backgroundColor;
    const ink = reference.color;
    const focusPaint = document.createElement('span');
    focusPaint.style.backgroundImage = `linear-gradient(${fill}, ${fill})`;
    region.append(focusPaint);

    const listbox = select(region, '#format');
    const checked = select(listbox, 'option:checked');
    const rest = getComputedStyle(checked);
    expect(rest.backgroundColor).toBe(fill);
    expect(rest.color).toBe(ink);
    expect(getComputedStyle(select(listbox, 'option:not(:checked)')).backgroundColor).not.toBe(
      fill,
    );
    expect(paintContrast(rest.color, rest.backgroundColor)).toBeGreaterThanOrEqual(4.5);

    listbox.focus({ focusVisible: true });
    expect(listbox).toBe(document.activeElement);
    const focused = getComputedStyle(checked);
    expect(focused.backgroundImage).toBe(getComputedStyle(focusPaint).backgroundImage);
    expect(focused.getPropertyValue('-webkit-text-fill-color')).toBe(ink);
    expect(
      paintContrast(focused.getPropertyValue('-webkit-text-fill-color'), fill),
    ).toBeGreaterThanOrEqual(4.5);
  },
);

it('S2 activates an ordinary destination and paints checked filters', async () => {
  expect(await probe('link')).toEqual({ scriptsDisabled: true, hash: '#help' });
  const region = mount();
  const local = selectInput(region, '#tag-local');
  const label = select(region, 'label[for="tag-local"]');
  expect(getComputedStyle(label, '::before').content).toBe('none');
  label.click();
  expect(local.checked).toBe(true);
  expect(getComputedStyle(label, '::before').content).toBe('""');
});

it.each([
  { theme: 'onmars', scheme: 'light' },
  { theme: 'material3', scheme: 'dark' },
])(
  'S2 $theme $scheme display and unchecked filter chips match their component paint',
  async ({ theme, scheme }) => {
    defineChip();
    const region = mount(`
    <span data-ki-chip>Topic</span>
    <ki-chip type="input">Topic</ki-chip>
    <span data-ki-chip-filter>
      <input id="topic-filter" type="checkbox">
      <label data-ki-chip="filter" for="topic-filter">Filter</label>
    </span>
    <ki-chip type="filter">Filter</ki-chip>
  `);
    setContrastContext(region, theme, scheme, 'default');
    for (const [native, type] of [
      ['span[data-ki-chip]', 'input'],
      ['label[data-ki-chip="filter"]', 'filter'],
    ] as const) {
      const chip = select(region, `ki-chip[type="${type}"]`);
      await expect.poll(() => Boolean(chip.shadowRoot?.querySelector('[part="chip"]'))).toBe(true);
      const shadow = chip.shadowRoot;
      if (!shadow) throw new Error(`Expected rendered ${type} chip`);
      const componentPaint = getComputedStyle(select(shadow, '[part="chip"]'));
      const nativePaint = getComputedStyle(select(region, native));
      for (const property of ['background-color', 'color', 'border-inline-start-width']) {
        expect(nativePaint.getPropertyValue(property), `${type} ${property}`).toBe(
          componentPaint.getPropertyValue(property),
        );
      }
    }
  },
);

it('S3 paints checked choices and honors a disabled fieldset', () => {
  const region = mount();
  const checkbox = selectInput(region, '#available');
  const checkedRadio = selectInput(region, '#grid');
  const otherRadio = selectInput(region, '#list');
  const switchInput = selectInput(region, '#alerts');
  const restricted = selectInput(region, 'input[name="restricted"]');
  for (const control of [checkbox, otherRadio, switchInput]) {
    const paint = control.nextElementSibling;
    if (!paint) throw new Error('Expected choice artwork');
    const wasChecked = control.checked;
    control.click();
    expect(control.checked).toBe(!wasChecked);
    // Compare the tokens selected by the state immediately, before any paint transition.
    const expectedToken =
      control === switchInput
        ? '--ki-switch-unchecked-rest-track'
        : control === otherRadio
          ? '--ki-radio-selected-rest-bg'
          : '--ki-checkbox-checked-rest-bg';
    const currentToken = getComputedStyle(paint).getPropertyValue('--_ki-native-choice-bg');
    expect(currentToken.trim()).toBe(
      getComputedStyle(paint).getPropertyValue(expectedToken).trim(),
    );
  }
  expect(checkedRadio.checked).toBe(false);
  expect(restricted.matches(':disabled')).toBe(true);
  restricted.click();
  expect(restricted.checked).toBe(true);
});

it.each(themeCases.filter(({ contrast }) => contrast === 'default'))(
  'S3 $theme $scheme matches the registered disabled choice labels',
  async ({ theme, scheme }) => {
    defineCheckbox();
    defineRadio();
    defineSwitch();
    const kinds = ['checkbox', 'radio', 'switch'] as const;
    const region = mount(
      kinds
        .map((kind) => {
          const type = kind === 'radio' ? 'radio' : 'checkbox';
          const role = kind === 'switch' ? 'role="switch"' : '';
          const choice = (disabled: string) => `<label data-ki-choice="${kind}">
        <input type="${type}" ${role} ${disabled}>
        <span data-ki-indicator aria-hidden="true"></span> Disabled
      </label>`;
          return `<ki-${kind} disabled>Disabled</ki-${kind}>
        ${choice('disabled')}<fieldset disabled><legend>Group</legend>${choice('')}</fieldset>`;
        })
        .join(''),
    );
    setContrastContext(region, theme, scheme, 'default');

    for (const kind of kinds) {
      const component = select(region, `ki-${kind}`);
      await expect
        .poll(() => Boolean(component.shadowRoot?.querySelector('[part="label"]')))
        .toBe(true);
      const shadow = component.shadowRoot;
      if (!shadow) throw new Error(`Expected the registered ${kind}`);
      const reference = getComputedStyle(select(shadow, '[part="label"]')).color;
      for (const label of region.querySelectorAll(`label[data-ki-choice="${kind}"]`)) {
        expect(selectInput(label, 'input')).toBeDisabled();
        expect(getComputedStyle(label).color).toBe(reference);
      }
    }
  },
);

it.each(['checkbox', 'radio', 'switch'] as const)(
  'S3 centers the %s options and spaces adjacent labels without whitespace',
  (kind) => {
    const type = kind === 'radio' ? 'radio' : 'checkbox';
    const role = kind === 'switch' ? 'role="switch"' : '';
    const option = (size: 'sm' | 'md', state: string, label: string) =>
      `<label data-ki-choice="${kind}" data-ki-size="${size}"><input type="${type}" name="choice" ${role} ${state}><span data-ki-indicator aria-hidden="true"></span>${label}</label>`;
    const region = mount(option('sm', 'checked', 'First') + option('md', 'disabled', 'Second'));
    const first = select(region, 'label:first-child');
    const second = select(region, 'label:last-child');
    const center = (rect: DOMRect) => rect.top + rect.height / 2;
    const firstBox = first.getBoundingClientRect();
    const secondBox = second.getBoundingClientRect();
    expect(Math.abs(center(firstBox) - center(secondBox))).toBeLessThanOrEqual(1);
    expect(secondBox.left - firstBox.right).toBeGreaterThanOrEqual(7.5);

    for (const label of [first, second]) {
      const text = label.lastChild;
      if (!(text instanceof Text)) throw new TypeError('Expected bare choice label text');
      const range = document.createRange();
      range.selectNodeContents(text);
      const textCenter = center(range.getBoundingClientRect());
      for (const selector of ['input', '[data-ki-indicator]']) {
        const control = select(label, selector);
        expect(Math.abs(center(control.getBoundingClientRect()) - textCenter)).toBeLessThanOrEqual(
          2,
        );
      }
    }
  },
);

it('S3 stacks fieldset radios with the registered group spacing', async () => {
  defineRadioGroup();
  defineRadio();
  const region = mount(`${nativeControlsForm}
    <ki-radio-group label="View" value="grid" label-hidden>
      <ki-radio value="grid">Grid</ki-radio><ki-radio value="list">List</ki-radio>
    </ki-radio-group>`);
  const group = select(region, 'ki-radio-group');
  const first = select(group, 'ki-radio:first-child');
  const second = select(group, 'ki-radio:last-child');
  await expect.poll(() => Boolean(first.shadowRoot?.querySelector('[part="control"]'))).toBe(true);
  const grid = select(region, 'label:has(> #grid)').getBoundingClientRect();
  const list = select(region, 'label:has(> #list)').getBoundingClientRect();
  const referenceGap = second.getBoundingClientRect().top - first.getBoundingClientRect().bottom;
  const nativeGap = list.top - grid.bottom;
  expect(Math.abs(list.left - grid.left)).toBeLessThanOrEqual(1);
  expect(nativeGap).toBeGreaterThan(0);
  expect(Math.abs(nativeGap - referenceGap)).toBeLessThanOrEqual(1);
});

it.each(themeCases.filter(({ contrast }) => contrast === 'default'))(
  'S3 $theme $scheme matches the registered switch track, thumb, well and check',
  async ({ theme, scheme }) => {
    defineSwitch();
    const variants = [
      { size: 'sm', state: 'checked' },
      { size: 'md', state: '' },
      { size: 'lg', state: 'checked disabled' },
      { size: 'xl', state: 'disabled' },
    ];
    const region = mount(
      variants
        .map(
          ({ size, state }) => `
        <label data-ki-choice="switch" data-ki-size="${size}">
          <input type="checkbox" role="switch" ${state}>
          <span data-ki-indicator aria-hidden="true"></span> Alerts
        </label>
        <ki-switch size="${size}" ${state}>Alerts</ki-switch>`,
        )
        .join(''),
    );
    setContrastContext(region, theme, scheme, 'default');
    for (const component of region.querySelectorAll('ki-switch')) {
      await expect
        .poll(() => Boolean(component.shadowRoot?.querySelector('.glyph-check')))
        .toBe(true);
      const shadow = component.shadowRoot;
      const label = component.previousElementSibling;
      if (!shadow || !label) throw new Error('Expected paired switches');
      const indicator = select(label, '[data-ki-indicator]');
      const track = getComputedStyle(indicator);
      const thumb = getComputedStyle(indicator, '::before');
      const componentTrack = select(shadow, '[part="track"]');
      const componentThumb = select(shadow, '[part="thumb"]');
      const control = getComputedStyle(componentTrack);
      const thumbPaint = getComputedStyle(componentThumb);
      for (const property of [
        'inlineSize',
        'blockSize',
        'borderStartStartRadius',
        'borderBlockStartWidth',
        'borderBlockStartColor',
        'backgroundColor',
      ] as const) {
        expect(track[property], `track ${property}`).toBe(control[property]);
        expect(thumb[property], `thumb ${property}`).toBe(thumbPaint[property]);
      }
      const well = getComputedStyle(label, '::before');
      const componentWell = getComputedStyle(componentTrack, '::before');
      expect(well.backgroundImage).toBe(componentWell.backgroundImage);
      expect(well.borderStartStartRadius).toBe(componentWell.borderStartStartRadius);
      expect(well.blockSize).toBe(componentWell.blockSize);
      const trackBox = componentTrack.getBoundingClientRect();
      const thumbBox = componentThumb.getBoundingClientRect();
      const thumbStart =
        Number.parseFloat(track.borderInlineStartWidth) + Number.parseFloat(thumb.insetInlineStart);
      expect(Math.abs(thumbStart - (thumbBox.left - trackBox.left))).toBeLessThanOrEqual(1);

      const check = getComputedStyle(indicator, '::after');
      if (!component.hasAttribute('checked')) {
        expect(check.maskImage).toBe('none');
        expect(check.backgroundColor).toBe(getComputedStyle(select(shadow, '.glyph-dash')).color);
        continue;
      }
      const reference = shadow.querySelector('.glyph-check');
      if (!reference) throw new Error('Expected a registered switch check');
      const referencePaint = getComputedStyle(reference);
      expect(check.maskImage).toContain('data:image/svg+xml');
      expect(check.inlineSize).toBe(referencePaint.inlineSize);
      expect(check.blockSize).toBe(referencePaint.blockSize);
      expect(check.backgroundColor).toBe(referencePaint.color);
      for (const [inset, size] of [
        ['insetInlineStart', 'inlineSize'],
        ['insetBlockStart', 'blockSize'],
      ] as const) {
        const checkCenter = Number.parseFloat(check[inset]) + Number.parseFloat(check[size]) / 2;
        const thumbCenter = Number.parseFloat(thumb[inset]) + Number.parseFloat(thumb[size]) / 2;
        expect(Math.abs(checkCenter - thumbCenter)).toBeLessThanOrEqual(1);
      }
    }
  },
);

it('S3 pressed choices and filters use their active palette while the pointer hovers', async () => {
  const region = mount();
  await browserCommands.emulateReducedMotion('reduce');
  try {
    const indicator = select(region, '#available + span');
    await browserCommands.setMousePressed('label:has(> #available)');
    const paint = getComputedStyle(indicator);
    expect(paint.getPropertyValue('--_ki-native-choice-bg').trim()).toBe(
      paint.getPropertyValue('--ki-checkbox-unchecked-active-bg').trim(),
    );
    await browserCommands.setMousePressed(null);

    const reference = document.createElement('span');
    reference.style.backgroundColor = 'var(--ki-chip-pressed-bg)';
    region.append(reference);
    const filter = 'label[for="tag-local"]';
    await browserCommands.setMousePressed(filter);
    expect(getComputedStyle(select(region, filter)).backgroundColor).toBe(
      getComputedStyle(reference).backgroundColor,
    );
  } finally {
    await browserCommands.setMousePressed(null);
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S4 the script-disabled keyboard path is visible at 320 CSS pixels', async () => {
  const ids = [
    'query',
    'notes',
    'language',
    'format',
    'link',
    'tag-news',
    'tag-local',
    'recent',
    'available',
    'grid',
    'alerts',
  ];
  expect(await probe('keyboard')).toEqual({
    scriptsDisabled: true,
    fits: true,
    stops: ids.map((id) => ({ id, outlined: true })),
  });
});

it('S4 scrolls wrapped checkbox and radio chips into view at 200 percent zoom', async () => {
  const result = await browserCommands.nativeControlsWithoutJavaScript(
    staticCss,
    zoomedFilterChips,
    'zoomed-keyboard',
  );
  expect(result).toEqual({
    scriptsDisabled: true,
    checkboxInitiallyInView: false,
    checkbox: { focused: true, outlined: true, inView: true, checked: false },
    firstRadio: { focused: true, outlined: true, inView: true, checked: true },
    radioInitiallyInView: false,
    radio: { focused: true, outlined: true, inView: true, checked: true },
  });
});

it('S5 exposes native names, descriptions, states and error text and passes axe', async () => {
  const region = mount();
  expect(select(region, '#query')).toHaveAccessibleName('Búsqueda');
  expect(select(region, '#query')).toHaveAccessibleDescription('Busca por título.');
  expect(select(region, '#notes')).toHaveAccessibleName('Notas');
  expect(select(region, '#notes')).toHaveAccessibleDescription('Añade contexto. Revisa la nota.');
  expect(select(region, '#notes')).toHaveAttribute('aria-invalid', 'true');
  expect(select(region, '#tag-news')).toHaveRole('checkbox');
  expect(select(region, '#tag-news')).toBeChecked();
  expect(select(region, '#tag-news')).toHaveAccessibleName('Noticias');
  expect(select(region, '#recent')).toHaveRole('radio');
  expect(select(region, '#alerts')).toHaveAccessibleName('Avisos');
  expect(select(region, '#alerts')).toHaveRole('switch');
  expect(select(region, '#format')).toHaveRole('listbox');
  expect(await browserCommands.ariaSnapshot('#alerts')).toContain('switch "Avisos"');
  await expectAccessible(region);
});

it('S5 checks listbox option ink and the native switch mark when axe needs a paint review', async () => {
  const region = mount();
  const listbox = select(region, '#format');
  const selected = select(listbox, 'option:checked');
  const label = select(region, 'label[data-ki-choice="switch"]');
  const mark = select(label, '[data-ki-indicator]');
  expect(verifiesHtmlTextContrast(listbox)).toBe(true);
  expect(verifiesNativeSwitchMark(label)).toBe(true);

  selected.style.setProperty('-webkit-text-fill-color', getComputedStyle(selected).backgroundColor);
  const thumb = getComputedStyle(mark, '::before').backgroundColor;
  label.style.setProperty('--ki-switch-glyph-checked', thumb);
  await expect.poll(() => getComputedStyle(mark, '::after').backgroundColor).toBe(thumb);
  expect(verifiesHtmlTextContrast(listbox)).toBe(false);
  expect(verifiesNativeSwitchMark(label)).toBe(false);
});

it('S6 S7 submits successful entries and resets authored defaults with scripts disabled', async () => {
  const result = await probe('edit');
  const defaults = [
    ['query', 'amanecer'],
    ['notes', 'Inicial'],
    ['language', 'es'],
    ['format', 'text'],
    ['tag', 'news'],
    ['order', 'recent'],
    ['view', 'grid'],
    ['alerts', 'on'],
  ];
  const edited = [
    ['query', 'atardecer'],
    ['notes', 'Revisado'],
    ['language', 'en'],
    ['format', 'audio'],
    ['format', 'video'],
    ['tag', 'news'],
    ['tag', 'local'],
    ['order', 'oldest'],
    ['available', 'yes'],
    ['view', 'list'],
  ];
  const submitted = [...edited, ['intent', 'export']];
  expect(result.scriptsDisabled).toBe(true);
  expect(result.defaults).toEqual(defaults);
  expect(result.edited).toEqual(edited);
  expect(result.reset).toEqual(defaults);
  expect(result.withSubmitter).toEqual(submitted);
  expect(result.requests).toHaveLength(1);
  const destination = new URL(result.requests?.[0] ?? '');
  expect(destination.pathname).toBe('/export');
  expect([...destination.searchParams]).toEqual(submitted);
});

const controlSurfaces = ['base', 's0', 's1', 's2', 's3'];

function paintedEdgeColors(paint: CSSStyleDeclaration): string[] {
  return ['block-start', 'block-end', 'inline-start', 'inline-end'].flatMap((side) => {
    const width = Number.parseFloat(paint.getPropertyValue(`border-${side}-width`));
    const style = paint.getPropertyValue(`border-${side}-style`);
    const color = paint.getPropertyValue(`border-${side}-color`);
    return width > 0 && style !== 'none' && style !== 'hidden' && alphaOf(color) > 0 ? [color] : [];
  });
}

function expectBoundary(paint: CSSStyleDeclaration, outside: string, label: string) {
  // A solid checked fill can itself delineate the edge when its border is transparent.
  const ratio = Math.max(
    ...[...paintedEdgeColors(paint), paint.backgroundColor].map((ink) =>
      paintContrast(ink, outside),
    ),
  );
  expect(ratio, `${label} boundary`).toBeGreaterThanOrEqual(3);
}

function setContrastContext(region: HTMLElement, theme: string, scheme: string, contrast: string) {
  region.dataset.kiTheme = theme;
  region.dataset.kiColorScheme = scheme;
  if (contrast === 'more') region.dataset.kiContrast = 'more';
  if (contrast === 'reduce-transparency') region.dataset.kiTransparency = 'reduce';
}

it.each(themeCases)(
  'S8 $theme $scheme $contrast clears text and non-text contrast',
  ({ theme, scheme, contrast }) => {
    const region = mount(`${nativeControlsForm}
      <label data-ki-choice="switch">
        <input type="checkbox" role="switch">
        <span data-ki-indicator aria-hidden="true"></span> Off
      </label>`);
    setContrastContext(region, theme, scheme, contrast);
    const surface = getComputedStyle(region).backgroundColor;
    // Kimen's native sheets leave a plain button to the browser's own paint.
    for (const measurement of textMeasurements(region, {
      exclude: [
        ...region.querySelectorAll('button, label:has(> input:disabled), input:disabled + label'),
      ],
    })) {
      expect(measurement.ratio, measurement.text).toBeGreaterThanOrEqual(4.5);
    }
    const controls = [...region.querySelectorAll(fields)];
    const chips = [
      ...region.querySelectorAll(
        'a[data-ki-chip], label[data-ki-chip]:not(input:disabled + label)',
      ),
    ];
    const indicators = [
      ...region.querySelectorAll('label:not(:has(> input:disabled)) > [data-ki-indicator]'),
    ];
    for (const surfaceName of controlSurfaces) {
      region.style.backgroundColor = `var(--ki-surface-${surfaceName})`;
      const outside = getComputedStyle(region).backgroundColor;
      for (const control of [...controls, ...chips, ...indicators]) {
        expectBoundary(
          getComputedStyle(control),
          outside,
          `${control.id || control.localName} on ${surfaceName}`,
        );
      }
    }
    region.style.backgroundColor = 'var(--ki-surface-base)';
    for (const field of controls) {
      const paint = getComputedStyle(field);
      expect(paintContrast(paint.color, paint.backgroundColor), field.id).toBeGreaterThanOrEqual(
        4.5,
      );
    }
    for (const chip of chips) {
      const paint = getComputedStyle(chip);
      if (chip.matches('input:checked + label')) {
        const mark = getComputedStyle(chip, '::before');
        expect(
          paintContrast(mark.borderBlockEndColor, paint.backgroundColor),
        ).toBeGreaterThanOrEqual(3);
      }
    }
    for (const indicator of indicators) {
      const paint = getComputedStyle(indicator);
      const mark = getComputedStyle(indicator, '::before');
      const choice = indicator.parentElement?.dataset.kiChoice;
      if (mark.content === 'none') continue;
      if (choice === 'switch') {
        const glyph = getComputedStyle(indicator, '::after');
        // The off state has a contrasting track boundary. Its unmarked thumb
        // is decorative. Check the on-state mark against the thumb it paints on.
        if (alphaOf(glyph.backgroundColor) > 0) {
          expect(paintContrast(glyph.backgroundColor, mark.backgroundColor)).toBeGreaterThanOrEqual(
            3,
          );
        }
        continue;
      }
      const markInk = choice === 'checkbox' ? mark.borderBlockEndColor : mark.backgroundColor;
      expect(paintContrast(markInk, paint.backgroundColor), choice).toBeGreaterThanOrEqual(3);
    }
    const query = select(region, '#query');
    query.focus({ focusVisible: true });
    expect(paintContrast(getComputedStyle(query).outlineColor, surface)).toBeGreaterThanOrEqual(3);
  },
);

it.each(themeCases)(
  'S8 $theme $scheme $contrast paints invalid edges across the surface scale',
  ({ theme, scheme, contrast }) => {
    const region = mount();
    setContrastContext(region, theme, scheme, contrast);
    const switchInput = selectInput(region, '#alerts');
    expect(switchInput.checked).toBe(true);
    for (const control of region.querySelectorAll(`${fields}, #available, #tag-local, #alerts`)) {
      control.setAttribute('aria-invalid', 'true');
    }
    const switchTrack = select(region, '#alerts + [data-ki-indicator]');
    const switchPaint = getComputedStyle(switchTrack);
    expect(switchPaint.borderBlockStartStyle).toBe('dashed');
    expect(switchPaint.backgroundClip).toBe('padding-box');
    expect(getComputedStyle(select(region, 'label:has(> #alerts)'), '::before').content).toBe(
      'none',
    );

    const invalidPaint = [
      ...region.querySelectorAll(
        `${fields}, #available + [data-ki-indicator], label[for="tag-local"]`,
      ),
      switchTrack,
    ];
    const floor = contrast === 'more' ? 4.5 : 3;
    for (const surfaceName of controlSurfaces) {
      region.style.backgroundColor = `var(--ki-surface-${surfaceName})`;
      const outside = getComputedStyle(region).backgroundColor;
      for (const control of invalidPaint) {
        const edges = paintedEdgeColors(getComputedStyle(control));
        const label = `${control.id || control.localName} on ${surfaceName}`;
        expect(edges.length, label).toBeGreaterThan(0);
        for (const edge of edges) {
          expect(paintContrast(edge, outside), label).toBeGreaterThanOrEqual(floor);
        }
      }
    }
  },
);

it('S8 tracks compact field density and reserves touch targets for fields and choices', () => {
  const region = mount();
  const field = select(region, '#query');
  const regular = field.getBoundingClientRect().height;
  region.dataset.kiDensity = 'compact';
  expect(field.getBoundingClientRect().height).toBeLessThan(regular);
  region.dataset.kiDensity = 'touch';
  for (const selector of ['#query', 'label[data-ki-choice="checkbox"]']) {
    const control = select(region, selector);
    expect(control.getBoundingClientRect().height).toBeGreaterThanOrEqual(44);
  }
});

it.each(['sm', 'md'])(
  'S8 keeps %s chip paint at the registered height in touch density',
  async (size) => {
    defineChip();
    const region = mount(`
    <div><a href="#more" data-ki-chip data-ki-size="${size}">Browse</a></div>
    <div><span data-ki-chip-filter>
      <input id="touch-filter" type="checkbox">
      <label data-ki-chip="filter" data-ki-size="${size}" for="touch-filter">Filter</label>
    </span></div>
    <ki-chip type="filter" size="${size}">Filter</ki-chip>`);
    region.dataset.kiDensity = 'touch';
    const component = select(region, 'ki-chip');
    await expect
      .poll(() => Boolean(component.shadowRoot?.querySelector('[part="chip"]')))
      .toBe(true);
    const shadow = component.shadowRoot;
    if (!shadow) throw new Error('Expected rendered chip');
    const expected = select(shadow, '[part="chip"]').getBoundingClientRect().height;
    for (const selector of ['a[data-ki-chip]', 'label[data-ki-chip="filter"]']) {
      const chip = select(region, selector);
      const box = chip.getBoundingClientRect();
      expect(box.height).toBeCloseTo(expected, 1);
      const target = getComputedStyle(chip, '::after');
      expect(Number.parseFloat(target.blockSize)).toBeGreaterThanOrEqual(44);
      expect(Number.parseFloat(target.inlineSize)).toBeGreaterThanOrEqual(44);
      expect(document.elementFromPoint(box.left + box.width / 2, box.top - 2)).toBe(chip);
    }
  },
);

it('S9 preserves a forced-palette boundary, mark and visible focus', async (context) => {
  await browserCommands.emulateForcedColors('active');
  try {
    await requireForcedColorsQuery(context);
    const region = mount();
    const field = select(region, '#query');
    const chip = select(region, 'label[for="tag-news"]');
    const radio = select(region, '#grid + [data-ki-indicator]');
    const radioOff = select(region, '#list + [data-ki-indicator]');
    const requiredChoice = selectInput(region, '#available');
    const invalidIndicator = select(region, '#available + [data-ki-indicator]');
    const systemInk = document.createElement('span');
    systemInk.style.color = 'CanvasText';
    systemInk.style.forcedColorAdjust = 'none';
    region.append(systemInk);
    requiredChoice.required = true;
    select(region, 'button[type="submit"]').click();
    await expect.poll(() => requiredChoice.matches(':user-invalid')).toBe(true);
    const invalidPaint = getComputedStyle(invalidIndicator);
    expect(invalidPaint.borderBlockStartStyle).toBe('dashed');
    expect(invalidPaint.borderBlockStartColor).toBe(getComputedStyle(systemInk).color);
    field.focus({ focusVisible: true });
    const fieldStyle = getComputedStyle(field);
    systemInk.style.color = 'FieldText';
    expect(fieldStyle.outlineStyle).toBe('solid');
    expect(fieldStyle.borderInlineStartColor).toBe(getComputedStyle(systemInk).color);
    expect(
      paintContrast(fieldStyle.borderInlineStartColor, getComputedStyle(region).backgroundColor),
    ).toBeGreaterThanOrEqual(3);
    systemInk.style.color = 'CanvasText';
    expect(getComputedStyle(select(region, '#notes')).borderBlockStartStyle).toBe('dashed');
    expect(getComputedStyle(chip, '::before').content).toBe('""');
    const checkedFilter = selectInput(region, '#tag-news');
    expect(checkedFilter.checked).toBe(true);
    const checkedFill = getComputedStyle(chip).backgroundColor;
    checkedFilter.setAttribute('aria-invalid', 'true');
    await expect
      .poll(() => getComputedStyle(chip).borderBlockStartColor)
      .toBe(getComputedStyle(systemInk).color);
    const invalidFilterPaint = getComputedStyle(chip);
    expect(invalidFilterPaint.borderBlockStartStyle).toBe('dashed');
    expect(invalidFilterPaint.backgroundClip).toBe('padding-box');
    expect(invalidFilterPaint.backgroundColor).toBe(checkedFill);

    const switchIndicator = select(region, '#alerts + [data-ki-indicator]');
    const switchCheck = getComputedStyle(switchIndicator, '::after');
    expect(switchCheck.maskImage).toContain('data:image/svg+xml');
    expect(
      paintContrast(
        switchCheck.backgroundColor,
        getComputedStyle(switchIndicator, '::before').backgroundColor,
      ),
    ).toBeGreaterThanOrEqual(3);

    expect(getComputedStyle(radio).backgroundColor).not.toBe(
      getComputedStyle(radioOff).backgroundColor,
    );
    expect(
      paintContrast(
        getComputedStyle(radio, '::before').backgroundColor,
        getComputedStyle(radio).backgroundColor,
      ),
    ).toBeGreaterThanOrEqual(3);

    const dropdown = select(region, '#language');
    const dropdownPaint = getComputedStyle(dropdown);
    expect(dropdownPaint.appearance).toBe('auto');
    expect(dropdownPaint.backgroundImage).toBe('none');
    systemInk.style.color = 'FieldText';
    expect(dropdownPaint.borderBlockEndColor).toBe(getComputedStyle(systemInk).color);
    expect(dropdownPaint.boxShadow).toBe('none');
    dropdown.focus({ focusVisible: true });
    systemInk.style.color = 'Highlight';
    expect(dropdownPaint.outlineStyle).toBe('solid');
    expect(dropdownPaint.outlineColor).toBe(getComputedStyle(systemInk).color);
    expect(dropdownPaint.boxShadow).toBe('none');

    systemInk.style.color = 'GrayText';
    for (const selector of ['input[name="restricted"]', '#grid', '#alerts']) {
      const control = selectInput(region, selector);
      control.disabled = true;
      const label = select(region, `label[data-ki-choice]:has(> ${selector})`);
      expect(getComputedStyle(label).color).toBe(getComputedStyle(systemInk).color);
    }
  } finally {
    await browserCommands.emulateForcedColors(null);
  }
});

it('S9 uses the system selection colours for native listbox options', async (context) => {
  await browserCommands.emulateForcedColors('active');
  try {
    await requireForcedColorsQuery(context);
    const region = mount();
    const system = document.createElement('span');
    system.style.forcedColorAdjust = 'none';
    system.style.backgroundImage = 'linear-gradient(SelectedItem, SelectedItem)';
    system.style.color = 'SelectedItemText';
    region.append(system);
    const expected = getComputedStyle(system);
    const listbox = select(region, '#format');
    const row = select(listbox, 'option:checked');
    for (const focused of [false, true]) {
      if (focused) listbox.focus({ focusVisible: true });
      const paint = getComputedStyle(row);
      expect(paint.backgroundImage).toBe(expected.backgroundImage);
      expect(paint.getPropertyValue('-webkit-text-fill-color')).toBe(expected.color);
    }
  } finally {
    await browserCommands.emulateForcedColors(null);
  }
});

it('S10 applies state feedback without transitions when motion is reduced', async () => {
  const region = mount();
  const targets = ['#query', 'label[for="tag-news"]', '#alerts + span'];
  await browserCommands.emulateReducedMotion('reduce');
  try {
    for (const selector of targets) {
      expect(getComputedStyle(select(region, selector)).transitionDuration).toBe('0s');
    }
    const checkbox = selectInput(region, '#tag-news');
    checkbox.click();
    expect(getComputedStyle(select(region, targets[1] ?? ''), '::before').content).toBe('none');
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S11 blocks an invalid submission and leaves the authored error visible', async () => {
  const result = await probe('validation');
  expect(result).toMatchObject({
    scriptsDisabled: true,
    requests: [],
    focused: true,
    userInvalid: true,
  });
  const region = mount();
  setContrastContext(region, 'onmars', 'light', 'default');
  const rest = document.createElement('span');
  rest.style.color = 'var(--ki-input-rest-border)';
  rest.style.backgroundColor = 'var(--ki-input-rest-bg)';
  const invalid = document.createElement('span');
  invalid.style.color = 'var(--ki-text-danger-high-em)';
  invalid.style.backgroundColor = 'var(--ki-input-invalid-bg)';
  region.append(rest, invalid);
  const restPaint = getComputedStyle(rest);
  const errorPaint = getComputedStyle(invalid);
  expect(result.beforePaint?.borderWidth).toBeGreaterThan(0);
  expect(result.beforePaint?.border).toBe(restPaint.color);
  expect(result.beforePaint?.fill).toBe(restPaint.backgroundColor);
  expect(result.afterPaint?.borderWidth).toBeGreaterThan(0);
  expect(result.afterPaint?.border).toBe(errorPaint.color);
  expect(result.afterPaint?.border).not.toBe(result.beforePaint?.border);
  expect(result.afterPaint?.fill).toBe(errorPaint.backgroundColor);

  expect(select(region, '#notes-error')).toBeVisible();
  expect(select(region, '#notes')).toHaveAccessibleDescription('Añade contexto. Revisa la nota.');
  expect(paintedEdgeColors(getComputedStyle(select(region, '#notes')))).toContain(errorPaint.color);
});

it('S12 only applies styling to opted-in markup', () => {
  document.body.innerHTML =
    '<input><textarea></textarea><select><option>One</option></select><span>Tag</span>';
  const appearance = () =>
    [...document.body.children].map((element) => {
      const paint = getComputedStyle(element);
      return [paint.display, paint.backgroundColor, paint.borderRadius, paint.fontFamily];
    });
  const before = appearance();
  document.head.append(stylesheet);
  expect(appearance()).toEqual(before);
});

it('S13 mirrors the fields, choice layout and switch travel in RTL', async () => {
  const region = mount();
  const dropdown = select(region, '#language');
  const ltrChevron = getComputedStyle(dropdown).backgroundPosition;
  region.dir = 'rtl';
  region.dataset.kiTheme = 'material3';
  const rtlDropdown = getComputedStyle(dropdown);
  expect(rtlDropdown.backgroundPosition).not.toBe(ltrChevron);
  expect(Number.parseFloat(rtlDropdown.paddingLeft)).toBeGreaterThan(
    Number.parseFloat(rtlDropdown.paddingRight),
  );
  for (const field of region.querySelectorAll(fields)) {
    const paint = getComputedStyle(field);
    expect(paint.direction).toBe('rtl');
    expect(paint.paddingInlineStart).toBe(paint.paddingRight);
    expect(paint.borderInlineEndWidth).toBe(paint.borderLeftWidth);
  }
  for (const selector of ['#available', '#grid', '#alerts']) {
    const indicator = select(region, `${selector} + [data-ki-indicator]`);
    const text = indicator.nextSibling;
    if (!(text instanceof Text)) throw new TypeError('Expected visible choice label text');
    const range = document.createRange();
    range.selectNodeContents(text);
    expect(indicator.getBoundingClientRect().left).toBeGreaterThanOrEqual(
      range.getBoundingClientRect().right - 1,
    );
  }
  const filter = select(region, 'label[for="tag-news"]');
  const filterCheck = getComputedStyle(filter, '::before');
  expect(filterCheck.borderRightStyle).toBe('solid');
  expect(filterCheck.borderLeftStyle).toBe('none');

  const track = select(region, '#alerts + [data-ki-indicator]');
  const rightInset = () => Number.parseFloat(getComputedStyle(track, '::before').right);
  const checked = rightInset();
  selectInput(region, '#alerts').click();
  await expect.poll(rightInset).toBeLessThan(checked);
  expect(getComputedStyle(track, '::after').maskImage).toBe('none');
});

it('S14 preserves Chromium contact autofill paint and script-free submission', async (context) => {
  const result = await browserCommands.nativeControlsWithoutJavaScript(
    staticCss,
    autofillForm,
    'autofill',
  );
  if (result.autofillSupported !== true) {
    expect(result.autofillSupported).toBe(false);
    markBrowserNotApplicable(context, 'chromium-contact-autofill');
  }
  const { beforeAutofill, afterAutofill } = result;
  expect(result.scriptsDisabled).toBe(true);
  expect(beforeAutofill.map(({ autofilled }) => autofilled)).toEqual([false, false, false]);
  expect(afterAutofill.map(({ autofilled }) => autofilled)).toEqual([true, true, true]);
  expect(afterAutofill.map(({ width, height }) => [width, height])).toEqual(
    beforeAutofill.map(({ width, height }) => [width, height]),
  );
  for (const { ink, fill } of afterAutofill) {
    expect(paintContrast(ink, fill)).toBeGreaterThanOrEqual(4.5);
  }
  expect(afterAutofill.map(({ value }) => value)).toEqual(['Alex', 'alex@example.test', '10001']);
  expect(result.requests.map((submitted) => [...new URL(submitted).searchParams])).toEqual([
    [
      ['first-name', 'Alex'],
      ['email', 'alex@example.test'],
      ['postal-code', '10001'],
    ],
  ]);
});
