// Review 0.15, «Formularios y acciones»: disabled and readonly fields read as
// such, field labels share one ink, and marks and messages match across
// controls. Every claim compares what two controls paint; nothing names a token.
import { afterAll, afterEach, beforeAll, describe, expect, it } from 'vitest';

import {
  byPart,
  findDeep,
  installKimen,
  mount,
  resetRoot,
  SCHEMES,
  settleAnimations,
  THEMES,
  themeDocument,
  uninstallKimen,
  unmountAll,
} from './modes';

beforeAll(installKimen);
afterAll(uninstallKimen);
afterEach(() => {
  unmountAll();
  resetRoot();
});

const part = (fixture: HTMLElement, selector: string, name: string): Element => {
  const host = fixture.querySelector<HTMLElement>(selector);
  if (!host) throw new Error(`no ${selector} mounted`);
  return findDeep(host, byPart(name));
};
const style = (fixture: HTMLElement, selector: string, name: string): CSSStyleDeclaration =>
  getComputedStyle(part(fixture, selector, name));
const surface = (fixture: HTMLElement, selector: string, name: string): string[] => {
  const painted = style(fixture, selector, name);
  return [painted.backgroundColor, painted.borderTopColor];
};

const themes = THEMES.flatMap((theme) => SCHEMES.map((scheme) => [theme, scheme] as const));

const DISABLED =
  '<ki-input label="Name" value="Ana" help-text="Help" disabled></ki-input>' +
  '<ki-combobox label="City" help-text="Help" value="ana" disabled><ki-option value="ana">Ana</ki-option></ki-combobox>' +
  '<ki-date-picker label="Date" help-text="Help" value="2026-05-04" disabled></ki-date-picker>' +
  '<ki-file-upload label="Files" help-text="Help" disabled></ki-file-upload>' +
  '<ki-code-input label="Code" value="123" disabled></ki-code-input>';

describe.each(themes)('disabled fields in %s %s', (theme, scheme) => {
  it.each([
    ['ki-combobox', 'field'],
    ['ki-date-picker', 'field'],
    ['ki-file-upload', 'drop-zone'],
    ['ki-code-input', 'cell'],
  ])('%s takes the surface, edge and ink of a disabled text field', async (tag, name) => {
    themeDocument(theme, scheme);
    const fixture = await mount(DISABLED);
    expect(surface(fixture, tag, name)).toEqual(surface(fixture, 'ki-input', 'field'));

    const ink = style(fixture, 'ki-input', 'input').color;
    const text =
      tag === 'ki-combobox' || tag === 'ki-date-picker'
        ? style(fixture, tag, 'input').color
        : style(fixture, tag, name).color;
    expect(text).toBe(ink);
    const label = style(fixture, 'ki-input', 'label').color;
    expect(style(fixture, tag, 'label').color).toBe(label);
    if (tag !== 'ki-code-input') {
      expect(style(fixture, tag, 'help').color).toBe(style(fixture, 'ki-input', 'help').color);
    }
  });

  it('dims the icon of the date picker and the browse action of the upload', async () => {
    themeDocument(theme, scheme);
    const fixture = await mount(DISABLED);
    const ink = style(fixture, 'ki-input', 'input').color;
    expect(style(fixture, 'ki-date-picker', 'trigger').color).toBe(ink);
    expect(style(fixture, 'ki-file-upload', 'browse').color).toBe(ink);
  });

  it('reads a disabled radio apart from an enabled one', async () => {
    themeDocument(theme, scheme);
    const fixture = await mount(
      '<ki-radio-group label="Plan"><ki-radio value="a">A</ki-radio>' +
        '<ki-radio value="b" disabled>B</ki-radio></ki-radio-group>' +
        '<ki-radio-group label="Off" disabled><ki-radio value="c">C</ki-radio></ki-radio-group>',
    );
    const enabled = style(fixture, 'ki-radio[value="a"]', 'label').color;
    expect(style(fixture, 'ki-radio[value="b"]', 'label').color).not.toBe(enabled);
    expect(style(fixture, 'ki-radio[value="c"]', 'label').color).not.toBe(enabled);
  });
});

const LABELLED = [
  'ki-select',
  'ki-textarea',
  'ki-number-input',
  'ki-time-input',
  'ki-rich-text-editor',
  'ki-combobox',
  'ki-date-picker',
  'ki-slider',
  'ki-rating',
  'ki-code-input',
  'ki-checkbox-group',
  'ki-radio-group',
  'ki-file-upload',
];

describe.each(themes)('field labels in %s %s', (theme, scheme) => {
  it('share the ink of the text field label, also in a disabled group', async () => {
    // Material 3 keeps its own slider and rating label inks.
    const tags =
      theme === 'material3'
        ? LABELLED.filter((tag) => tag !== 'ki-slider' && tag !== 'ki-rating')
        : LABELLED;
    themeDocument(theme, scheme);
    const fixture = await mount(
      `<ki-input label="Name"></ki-input>${tags.map((tag) => `<${tag} label="L"></${tag}>`).join('')}` +
        '<ki-color-picker label="Colour"></ki-color-picker>',
    );
    const ink = style(fixture, 'ki-input', 'label').color;
    for (const tag of tags) expect(style(fixture, tag, 'label').color, tag).toBe(ink);
    const color = fixture.querySelector('ki-color-picker')?.shadowRoot?.querySelector('.label');
    expect(color && getComputedStyle(color).color).toBe(ink);
  });

  it('dim the legend of a disabled group', async () => {
    themeDocument(theme, scheme);
    const fixture = await mount(
      '<ki-input label="Name" disabled></ki-input>' +
        '<ki-checkbox-group label="Regions" disabled><ki-checkbox>A</ki-checkbox></ki-checkbox-group>' +
        '<ki-radio-group label="Plan" disabled><ki-radio value="a">A</ki-radio></ki-radio-group>',
    );
    const ink = style(fixture, 'ki-input', 'label').color;
    expect(style(fixture, 'ki-checkbox-group', 'label').color).toBe(ink);
    expect(style(fixture, 'ki-radio-group', 'label').color).toBe(ink);
  });
});

describe.each(SCHEMES)('onmars %s', (scheme) => {
  it('fills a readonly textarea as a readonly text field, not as an editable one', async () => {
    themeDocument('onmars', scheme);
    const fixture = await mount(
      '<ki-input label="A" readonly></ki-input><ki-textarea label="B" readonly></ki-textarea>' +
        '<ki-textarea class="editable" label="C"></ki-textarea>',
    );
    const readonly = style(fixture, 'ki-textarea[readonly]', 'field').backgroundColor;
    expect(readonly).toBe(style(fixture, 'ki-input', 'field').backgroundColor);
    // In dark the text field itself rests on the readonly surface.
    if (scheme === 'light') {
      expect(readonly).not.toBe(style(fixture, '.editable', 'field').backgroundColor);
    }
  });

  it('paints a partial checkbox in the same ink as a checked one', async () => {
    themeDocument('onmars', scheme);
    const fixture = await mount(
      '<ki-checkbox checked>A</ki-checkbox><ki-checkbox indeterminate>B</ki-checkbox>',
    );
    const box = (selector: string) => {
      const painted = style(fixture, selector, 'control');
      return [painted.backgroundColor, painted.borderTopColor, painted.color];
    };
    await settleAnimations();
    expect(box('ki-checkbox[indeterminate]')).toEqual(box('ki-checkbox[checked]'));
  });
});

it.each(['ltr', 'rtl'])('spaces horizontal options wider than box to label (%s)', async (dir) => {
  const fixture = await mount(
    `<div dir="${dir}"><ki-checkbox-group label="Regions" orientation="horizontal">` +
      '<ki-checkbox>Europe</ki-checkbox><ki-checkbox>Asia</ki-checkbox></ki-checkbox-group></div>',
  );
  const [first, second] = [...fixture.querySelectorAll<HTMLElement>('ki-checkbox')];
  if (!first || !second) throw new Error('two options expected');
  const box = findDeep(first, byPart('control')).getBoundingClientRect();
  const label = findDeep(first, byPart('label')).getBoundingClientRect();
  const inner = dir === 'ltr' ? label.left - box.right : box.left - label.right;
  const one = first.getBoundingClientRect();
  const two = second.getBoundingClientRect();
  const between = dir === 'ltr' ? two.left - one.right : one.left - two.right;
  expect(between).toBeGreaterThan(inner);
});

it.each(['ki-combobox', 'ki-date-picker'])(
  '%s marks its error message with the field error symbol',
  async (tag) => {
    const fixture = await mount(`<${tag} label="L" custom-error="Choose another"></${tag}>`);
    const error = part(fixture, tag, 'error');
    expect(error.textContent).toBe('Choose another');
    expect(error.querySelector('svg')?.getBoundingClientRect().width).toBeGreaterThan(0);
  },
);
