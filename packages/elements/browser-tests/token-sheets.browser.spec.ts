// @spec:166-tokens-core-and-component-sheets
import coreCss from '@kimen/tokens/css/core?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import fullCss from '@kimen/tokens/css?raw';
import { describe, expect, it } from 'vitest';

import { markBrowserNotApplicable } from './suite-applicability';
import {
  appendSheet,
  browserCommands,
  compare,
  firstDifferences,
  loadSheets,
  mount,
  paint,
  sheetFor,
  useTokenSheetFixture,
} from './token-sheets.fixture';

const kiButtonCss = sheetFor('ki-button');
const kiCardCss = sheetFor('ki-card');
const kiPaginationCss = sheetFor('ki-pagination');

function buttonIn(wrapper: HTMLElement): HTMLElement {
  const button = wrapper.querySelector<HTMLElement>('ki-button');
  if (button === null) throw new Error('the fixture mounts no ki-button');
  return button;
}

/** The element that paints a ki-button's fill: its native control. */
function buttonSurface(button: HTMLElement): Element {
  const surface = button.shadowRoot?.querySelector('button, a');
  if (surface === undefined || surface === null) throw new Error('ki-button rendered no control');
  return surface;
}

useTokenSheetFixture();

describe('a page loads only the token CSS its components need', () => {
  it('S1 a page with one component loads only the core and that component’s tokens', async () => {
    const html = '<ki-button variant="primary">Save</ki-button>';
    const { full, split } = await compare(html, [coreCss, kiButtonCss]);

    expect(firstDifferences(full, split)).toEqual([]);
    const root = getComputedStyle(document.documentElement);
    expect(root.getPropertyValue('--ki-alert-shell-bg')).toBe('');
    expect(root.getPropertyValue('--ki-card-border-color')).toBe('');
    expect(root.getPropertyValue('--ki-button-md-height')).not.toBe('');
  });

  it('S3 a component that renders other components brings their tokens in its own sheet', async () => {
    const html = '<ki-pagination pages="12" page="4" label="Results"></ki-pagination>';
    const { full, split } = await compare(html, [coreCss, kiPaginationCss]);

    // It renders its icons and arrow buttons inside its own shadow tree.
    expect(full.some((line) => /^\d+ ki-icon /u.test(line))).toBe(true);
    expect(firstDifferences(full, split)).toEqual([]);
  });
});

describe('themes, preference modes and overrides restyle a split page as a full one', () => {
  it('S4 a semantic override on the root restyles a component painted from the split sheets', async () => {
    loadSheets(coreCss, kiButtonCss, ':root { --ki-surface-primary-med-em: #7a1fa2; }');
    const wrapper = await mount('<ki-button variant="primary">Save</ki-button>');

    expect(getComputedStyle(buttonSurface(buttonIn(wrapper))).backgroundColor).toBe(
      'rgb(122, 31, 162)',
    );
  });

  it('S5 a component override on the root wins even when the component’s sheet loads later', async () => {
    loadSheets(coreCss, ':root { --ki-button-md-height: 3rem; }');
    appendSheet(kiButtonCss);
    const wrapper = await mount('<ki-button size="md">Save</ki-button>');

    expect(buttonIn(wrapper).getBoundingClientRect().height).toBe(48);
  });

  it('S5 a small button corner override on the root wins when it loads before the core', async () => {
    loadSheets(':root { --ki-button-sm-radius: 3px; }', coreCss, kiButtonCss);
    const wrapper = await mount('<ki-button size="sm">Save</ki-button>');

    expect(getComputedStyle(buttonSurface(buttonIn(wrapper))).borderRadius).toBe('3px');
  });

  it('S6 a Material 3 region restyles a split-sheet component as it does with the full sheet', async () => {
    const html = '<ki-button variant="primary">Save</ki-button>';
    const { full, split } = await compare(html, [coreCss, kiButtonCss], {
      theme: 'material3',
      extra: [material3Css],
    });

    expect(firstDifferences(full, split)).toEqual([]);
    // The region really is Material 3: its pill-shaped button differs from onmars.
    loadSheets(fullCss);
    const onmars = paint(await mount(html));
    expect(onmars).not.toEqual(full);
  });

  it('S7 more contrast reaches the component tokens of a split sheet', async (context) => {
    const emulated = await browserCommands.emulateContrast('more');
    if (!emulated) {
      markBrowserNotApplicable(context, 'prefers-contrast');
      return;
    }
    try {
      const html = '<ki-card>Two seats, billed yearly.</ki-card>';
      const { full, split } = await compare(html, [coreCss, kiCardCss]);
      expect(firstDifferences(full, split)).toEqual([]);

      await browserCommands.emulateContrast('no-preference');
      loadSheets(coreCss, kiCardCss);
      const standard = paint(await mount(html));
      expect(standard, 'more contrast changes the card’s border').not.toEqual(split);
    } finally {
      await browserCommands.emulateContrast(null);
    }
  });
});

describe('every existing import keeps working', () => {
  it('S9 loading the full sheet together with split sheets changes nothing', async () => {
    const html = '<ki-button variant="primary">Save</ki-button>';
    const { full, split } = await compare(html, [fullCss, coreCss, kiButtonCss]);

    expect(firstDifferences(full, split)).toEqual([]);
  });
});

it.each([
  ['onmars', 'light'],
  ['onmars', 'dark'],
  ['material3', 'light'],
  ['material3', 'dark'],
])('S14 preserves a borrowed Button token override in %s %s', async (theme, scheme) => {
  const html = `<div style="--ki-button-xs-radius: 21px"><ki-time-input label="Start time"></ki-time-input></div>`;
  const extra = theme === 'material3' ? [material3Css] : [];
  const { full, split } = await compare(html, [coreCss, sheetFor('ki-time-input')], {
    theme,
    scheme,
    extra,
  });
  expect(firstDifferences(full, split)).toEqual([]);
  const host = document.querySelector('ki-time-input');
  const controls = [...(host?.shadowRoot?.querySelectorAll('button') ?? [])];
  const radii = controls.map((control) => getComputedStyle(control).borderStartStartRadius);
  document.querySelector('div[style*="--ki-button-xs-radius"]')?.removeAttribute('style');
  const defaults = controls.map((control) => getComputedStyle(control).borderStartStartRadius);
  if (theme === 'onmars') expect(radii).not.toEqual(defaults);
});
