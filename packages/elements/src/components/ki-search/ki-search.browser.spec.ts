// @spec:099-ki-search
import { browserCheckApplies } from '../../../browser-tests/suite-applicability';
import tokensCss from '@kimen/tokens/css?raw';
import material3Css from '@kimen/tokens/css/material3?raw';
import { afterAll, afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { reactGuideExample } from '../../../browser-tests/doc-react-guide';

import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { defineAllComponents } from 'virtual:kimen-component-registrations';
import { mediaPreferencePollOptions } from '../../../browser-tests/media-preference';

const browser = commands as unknown as {
  installClock: () => Promise<void>;
  pauseClock: () => Promise<void>;
  fastForwardClock: (ms: number) => Promise<void>;
  resumeClock: () => Promise<void>;
  emulateForcedColors: (value: 'active' | null) => Promise<boolean | undefined>;
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};
const fixture = document.createElement('main');
const styles = document.createElement('style');
const suggestions = `
  <ki-search-suggestion value="ki-dialog" description="Component">Dialog</ki-search-suggestion>
  <ki-search-suggestion value="ki-drawer">Drawer</ki-search-suggestion>
  <ki-search-suggestion recent>button tokens</ki-search-suggestion>
`;
const combobox = () => page.getByRole('combobox', { name: 'Search Kimen' });
const searchbox = () => page.getByRole('searchbox', { name: 'Search Kimen' });

beforeAll(() => {
  defineAllComponents();
  styles.textContent = tokensCss + material3Css;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(async () => {
  fixture.replaceChildren();
  await page.viewport(414, 896);
  await parkPointer();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

async function mount(
  attributes = 'mode="docked"',
  content = suggestions,
  container: HTMLElement | ShadowRoot = fixture,
): Promise<HTMLKiSearchElement> {
  const search = document.createElement('ki-search');
  search.setAttribute('label', 'Search Kimen');
  // The fixtures below use static markup so attribute and child wiring pass
  // through the same entry point as author-written HTML.
  const markup = document.createElement('template');
  markup.innerHTML = `<ki-search ${attributes}>${content}</ki-search>`;
  const source = markup.content.firstElementChild;
  if (!source) throw new Error('Search fixture is missing');
  for (const attribute of source.attributes) {
    search.setAttribute(attribute.name, attribute.value);
  }
  search.append(...source.childNodes);
  container.append(search);
  await expect.poll(() => search.shadowRoot?.querySelector('[part=bar]')?.isConnected).toBe(true);
  return search;
}

function part(host: HTMLElement, name: string): HTMLElement {
  const element = host.shadowRoot?.querySelector<HTMLElement>(`[part~="${name}"]`);
  if (!element) throw new Error(`${host.localName} part ${name} is missing`);
  return element;
}

function record(host: HTMLElement, name: string) {
  const listener = vi.fn<(detail: unknown) => void>();
  host.addEventListener(name, (event) => {
    const detail: unknown = event instanceof CustomEvent ? event.detail : undefined;
    listener(detail);
  });
  return listener;
}

function expectShadowFocus(search: HTMLKiSearchElement, control: ReturnType<typeof combobox>) {
  return expect
    .poll(() => {
      const target = control.query();
      return target !== null && search.shadowRoot?.activeElement === target;
    })
    .toBe(true);
}

function query(search: HTMLKiSearchElement, bar: 'bar' | 'dialog-bar' = 'bar'): HTMLInputElement {
  const input = part(search, bar).querySelector('input');
  if (!input) throw new Error('Search input is missing');
  return input;
}

function edit(input: HTMLInputElement, value: string): void {
  input.value = value;
  input.dispatchEvent(new InputEvent('input', { bubbles: true, composed: true }));
}

it('S1 debounces edits and reports the latest query', async () => {
  const search = await mount();
  const listener = record(search, 'ki-input');
  try {
    await browser.installClock();
  } catch {
    // Another spec in this page may already have installed the page clock.
  }
  await browser.pauseClock();
  try {
    edit(query(search), 'dia');
    await browser.fastForwardClock(100);
    edit(query(search), 'dialog');
    await browser.fastForwardClock(100);
    expect(listener).not.toHaveBeenCalled();
    await browser.fastForwardClock(100);
    expect(listener).toHaveBeenCalledTimes(1);
    expect(listener.mock.calls[0]?.[0]).toEqual({ value: 'dialog' });
    expect(search.open).toBe(true);
  } finally {
    await browser.resumeClock();
  }
});

it('S2 runs a clicked suggestion and retains host results', async () => {
  const search = await mount('mode="docked"', `${suggestions}<p slot="results">Dialog guide</p>`);
  const listener = record(search, 'ki-search');
  await searchbox().click();
  await page.getByRole('option', { name: /^Dialog/ }).click();
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener.mock.calls[0]?.[0]).toEqual({ value: 'ki-dialog' });
  await expect.element(combobox()).toHaveValue('ki-dialog');
  await expect.element(page.getByText('Dialog guide')).toBeVisible();
});

it('S3 shows a named spinner above host results while loading', async () => {
  const search = await mount('mode="docked" open', '<p slot="results">Dialog guide</p>');
  search.loading = true;
  await expect.element(page.getByRole('status', { name: 'Loading suggestions' })).toBeVisible();
  await expect.element(page.getByText('Dialog guide')).toBeVisible();
});

it.each([599, 600])('S4 honors the auto breakpoint at %dpx', async (width) => {
  await page.viewport(width, 800);
  const search = await mount('mode="auto"');
  await searchbox().click();
  await expectShadowFocus(search, combobox());
  if (width < 600) {
    await expect.element(page.getByRole('dialog', { name: 'Search Kimen' })).toBeVisible();
    expect(search.shadowRoot?.querySelector('dialog')?.matches(':modal')).toBe(true);
  } else {
    await expect
      .poll(() => {
        const bar = part(search, 'bar').getBoundingClientRect();
        const view = part(search, 'view').getBoundingClientRect();
        return Math.abs(bar.bottom - view.top) < 12 && Math.abs(bar.left - view.left) < 2;
      })
      .toBe(true);
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  }
});

it('S5 emphasizes a case-insensitive literal match and honors highlight=false', async () => {
  const search = await mount('mode="docked" value="dia" open');
  await expect.element(page.getByRole('option', { name: /^Dialog/ })).toBeVisible();
  expect(search.shadowRoot?.querySelector('mark')?.textContent).toBe('Dia');
  search.setAttribute('highlight', 'false');
  await expect.poll(() => search.shadowRoot?.querySelector('mark')).toBeNull();
});

it('S6 moves the active descendant with both arrows and retains input focus', async () => {
  const search = await mount();
  await searchbox().click();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .poll(() => {
      const id = query(search).getAttribute('aria-activedescendant');
      return id && search.shadowRoot?.getElementById(id)?.textContent;
    })
    .toContain('Dialog');
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(page.getByRole('option', { name: /^Drawer/ }))
    .toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{ArrowUp}');
  await expectShadowFocus(search, combobox());
  await expect
    .element(page.getByRole('option', { name: /^Dialog/ }))
    .toHaveAttribute('aria-selected', 'true');
});

it('S7 uses the active suggestion for Enter', async () => {
  const search = await mount();
  const listener = record(search, 'ki-search');
  await searchbox().click();
  await userEvent.keyboard('{ArrowDown}{Enter}');
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener.mock.calls[0]?.[0]).toEqual({ value: 'ki-dialog' });
});

it('S8 submits the typed query with Enter when no suggestion is active', async () => {
  const search = await mount('mode="docked" value="overlay"');
  const listener = record(search, 'ki-search');
  await searchbox().click();
  await userEvent.keyboard('{Enter}');
  expect(listener).toHaveBeenCalledTimes(1);
  expect(listener.mock.calls[0]?.[0]).toEqual({ value: 'overlay' });
});

it.each(['typed Enter', 'suggestion Enter', 'suggestion click'] as const)(
  'S7 S8 S34 %s runs one query without submitting its form',
  async (activation) => {
    const form = document.createElement('form');
    fixture.append(form);
    const search = await mount('mode="docked" name="q" value="Calendar"', suggestions, form);
    const query = record(search, 'ki-search');
    const submit = vi.fn((event: SubmitEvent) => {
      event.preventDefault();
    });
    form.addEventListener('submit', submit);
    await searchbox().click();
    if (activation === 'suggestion click') {
      await page.getByRole('option', { name: /^Dialog/u }).click();
    } else {
      await userEvent.keyboard(
        activation === 'suggestion Enter' ? '{ArrowDown}{Enter}' : '{Enter}',
      );
    }
    const value = activation === 'typed Enter' ? 'Calendar' : 'ki-dialog';
    expect(query).toHaveBeenCalledExactlyOnceWith({ value });
    expect(submit).not.toHaveBeenCalled();
    form.requestSubmit();
    expect(submit).toHaveBeenCalledTimes(1);
    expect(new FormData(form).get('q')).toBe(value);
  },
);

it('S9 clears before closing on Escape', async () => {
  const search = await mount('mode="fullscreen" value="dialog"');
  const listener = record(search, 'ki-clear');
  await searchbox().click();
  await expectShadowFocus(search, combobox());
  await userEvent.keyboard('{Escape}');
  await expect.element(combobox()).toHaveValue('');
  expect(search.open).toBe(true);
  expect(listener).toHaveBeenCalledTimes(1);
});

it('S10 closes an empty modal and allows a click on the restored input to reopen it', async () => {
  const search = await mount('mode="fullscreen"');
  await searchbox().click();
  await expectShadowFocus(search, combobox());
  await userEvent.keyboard('{Escape}');
  await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
  await expectShadowFocus(search, searchbox());
  await searchbox().click();
  await expect.element(page.getByRole('dialog')).toBeVisible();
});

it('S11 includes a keyboard-operable removal control in the Recent group', async () => {
  const search = await mount('mode="docked"');
  await searchbox().click();
  await expectShadowFocus(search, combobox());
  const recent = page.getByRole('group', { name: 'Recent searches' });
  const run = recent.getByRole('button', { name: 'button tokens', exact: true });
  const remove = recent.getByRole('button', { name: 'Remove button tokens' });
  await userEvent.tab();
  await expectShadowFocus(search, run);
  await userEvent.tab();
  await expectShadowFocus(search, remove);
  await userEvent.keyboard('{Enter}');
  await expect.element(recent).not.toBeInTheDocument();
  await expectShadowFocus(search, combobox());
});

it('S11 displays a new recent query when the page reuses a removed child', async () => {
  const search = await mount('mode="docked" open');
  const child = search.querySelector('ki-search-suggestion[recent]');
  if (!child) throw new Error('Recent query fixture is missing');
  await page.getByRole('button', { name: 'Remove button tokens' }).click();
  child.textContent = 'color tokens';
  await expect.element(page.getByRole('button', { name: 'Remove color tokens' })).toBeVisible();
});

it('S2 keeps a docked view open during an internal pointer event across a closed shadow root', async () => {
  const parent = document.createElement('div');
  fixture.append(parent);
  const root = parent.attachShadow({ mode: 'closed' });
  const search = await mount('mode="docked" open', suggestions, root);
  const listener = record(search, 'ki-search');
  await expect.poll(() => part(search, 'view').matches(':popover-open')).toBe(true);
  const option = part(search, 'option');
  option.dispatchEvent(new PointerEvent('pointerdown', { bubbles: true, composed: true }));
  expect(search.open).toBe(true);
  option.click();
  expect(listener.mock.calls[0]?.[0]).toEqual({ value: 'ki-dialog' });
});

it('S12 names the collapsed search landmark and searchbox', async () => {
  await mount();
  const landmark = page.getByRole('search', { name: 'Search Kimen' });
  await expect.element(landmark.getByRole('searchbox', { name: 'Search Kimen' })).toBeVisible();
});

it('S13 exposes expanded autocomplete, separately announces the current count, and passes axe', async () => {
  const search = await mount('mode="docked" open');
  const entry = document.createElement('ki-search-suggestion');
  entry.textContent = 'Tabs';
  search.append(entry);
  await expect.element(combobox()).toHaveAttribute('aria-expanded', 'true');
  await expect.element(combobox()).toHaveAttribute('aria-autocomplete', 'list');
  const listId = page.getByRole('listbox').element().id;
  await expect.element(combobox()).toHaveAttribute('aria-controls', listId);
  const count = page.getByRole('status');
  await expect.element(count).toHaveAttribute('aria-live', 'polite');
  await expect.element(count).toHaveTextContent('3 suggestions');
  await expect.element(page.getByRole('group', { name: 'Recent searches' })).toBeVisible();
  await expectAccessible(fixture);
});

it('S14 makes background controls inert and returns focus from Back', async () => {
  const search = await mount('mode="fullscreen"');
  const outside = document.createElement('button');
  outside.textContent = 'Outside';
  fixture.append(outside);
  await searchbox().click();
  await expectShadowFocus(search, combobox());
  const bar = part(search, 'bar');
  expect(bar.inert).toBe(true);
  outside.focus();
  expect(search.shadowRoot?.activeElement).toBe(combobox().element());
  await expectAccessible(fixture);
  await page.getByRole('button', { name: 'Back' }).click();
  await expectShadowFocus(search, searchbox());
  expect(bar.inert).toBe(false);
});

it('S15 includes the query in submitted form data and honors disabled fieldsets', async () => {
  const form = document.createElement('form');
  const fieldset = document.createElement('fieldset');
  form.append(fieldset);
  fixture.append(form);
  await mount('mode="docked" name="q" value="dialog"', '', fieldset);
  const onSubmit = vi.fn((event: SubmitEvent) => {
    event.preventDefault();
    return new FormData(form).get('q');
  });
  form.addEventListener('submit', onSubmit);
  form.requestSubmit();
  expect(onSubmit.mock.results[0]?.value).toBe('dialog');
  fieldset.disabled = true;
  await expect.element(searchbox()).toBeDisabled();
  expect(new FormData(form).has('q')).toBe(false);
});

it.each(['docked', 'fullscreen'])(
  'S16 restores the %s field and form value before a render',
  async (mode) => {
    const form = document.createElement('form');
    fixture.append(form);
    const search = await mount(`mode="${mode}" open name="q" value="tokens"`, '', form);
    const input = query(search, mode === 'fullscreen' ? 'dialog-bar' : 'bar');

    edit(input, 'dialog');
    expect(new FormData(form).get('q')).toBe('dialog');
    form.reset();

    // Reset in the same task as the edit so Stencil has yet to render "dialog".
    expect(input.value).toBe('tokens');
    expect(new FormData(form).get('q')).toBe('tokens');
    await expect.element(page.getByRole('dialog')).not.toBeInTheDocument();
    await expect.element(searchbox()).toHaveValue('tokens');
  },
);

it('S17 applies independent background token overrides to the bar and view', async () => {
  const search = await mount('mode="docked" open');
  search.style.setProperty('--ki-search-bar-bg', 'rgb(245, 230, 210)');
  search.style.setProperty('--ki-search-view-bg', 'rgb(220, 235, 245)');
  await expect.element(page.getByRole('listbox')).toBeVisible();
  expect(getComputedStyle(part(search, 'bar')).backgroundColor).toBe('rgb(245, 230, 210)');
  expect(getComputedStyle(part(search, 'view')).backgroundColor).toBe('rgb(220, 235, 245)');
});

it('S18 puts the modal Back button at inline start in RTL', async () => {
  await mount('mode="fullscreen" dir="rtl" open');
  const back = page.getByRole('button', { name: 'Back' });
  await expect.element(back).toBeVisible();
  expect(back.element().getBoundingClientRect().left).toBeGreaterThan(
    combobox().element().getBoundingClientRect().right,
  );
});

if (browserCheckApplies('forced-colors')) {
  it('S19 shows a visible keyboard outline in forced colors', async (context) => {
    const active = await browser.emulateForcedColors('active');
    if (!active && !matchMedia('(forced-colors: active)').matches) {
      context.skip('Forced-colors emulation is unavailable in this engine');
    }
    try {
      const search = await mount();
      await userEvent.tab();
      await expectShadowFocus(search, combobox());
      const style = getComputedStyle(part(search, 'bar'));
      expect(style.outlineStyle).toBe('solid');
      expect(parseFloat(style.outlineWidth)).toBeGreaterThan(0);
    } finally {
      await browser.emulateForcedColors(null);
    }
  });
}

it('S20 shows the open view without motion when reduced motion is requested', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const search = await mount('mode="docked" open');
    await expect.element(page.getByRole('listbox')).toBeVisible();
    expect(part(search, 'view').getAnimations({ subtree: true })).toHaveLength(0);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S23 paints a medium onmars field with a distinct hover edge', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const search = await mount('mode="docked" value="dialog"');
    await expect.element(searchbox()).toBeVisible();
    const bar = part(search, 'bar');
    const paint = getComputedStyle(bar);
    expect(bar.getBoundingClientRect().height).toBe(40);
    expect(paint.borderStartStartRadius).toBe('10px');
    expect(paint.borderBlockStartWidth).toBe('1px');
    expect(getComputedStyle(query(search)).fontSize).toBe('13px');
    const clear = page.getByRole('button', { name: 'Clear search' });
    expect(clear.element().getBoundingClientRect().width).toBe(32);
    const restingEdge = paint.borderBlockStartColor;
    await page.getByRole('search', { name: 'Search Kimen' }).hover();
    await expect.poll(() => paint.borderBlockStartColor).not.toBe(restingEdge);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it('S24 paints a raised dock with a four-pixel gap and inset, and rounded options', async () => {
  const search = await mount('mode="docked" open');
  const option = page.getByRole('option', { name: /^Dialog/ });
  await expect.element(option).toBeVisible();
  const bar = part(search, 'bar').getBoundingClientRect();
  const view = part(search, 'view');
  const bounds = view.getBoundingClientRect();
  const paint = getComputedStyle(view);
  expect(bounds.top - bar.bottom).toBeCloseTo(4);
  expect(option.element().getBoundingClientRect().top - bounds.top).toBeCloseTo(5);
  expect(paint.borderBlockStartWidth).toBe('1px');
  expect(paint.borderStartStartRadius).toBe('12px');
  expect(paint.boxShadow).not.toBe('none');
  expect(getComputedStyle(option.element()).borderStartStartRadius).toBe('8px');
  const recent = page.getByRole('button', { name: 'button tokens', exact: true });
  expect(getComputedStyle(recent.element()).borderStartStartRadius).toBe('8px');
});

it('S26 rings the focused onmars field like the medium input', async () => {
  await browser.emulateReducedMotion('reduce');
  try {
    const reference = document.createElement('ki-input');
    reference.setAttribute('label', 'Reference field');
    fixture.append(reference);
    const search = await mount('mode="docked" value="dialog"');
    const field = page.getByRole('textbox', { name: 'Reference field' });
    await expect.element(field).toBeVisible();
    const ring = (element: Element) => {
      const paint = getComputedStyle(element);
      return {
        style: paint.outlineStyle,
        width: paint.outlineWidth,
        color: paint.outlineColor,
        offset: paint.outlineOffset,
        halo: paint.boxShadow,
      };
    };
    field.element().focus();
    const expected = ring(part(reference, 'field'));
    expect(expected.style).toBe('solid');
    query(search).focus();
    await expectShadowFocus(search, searchbox());
    expect(ring(part(search, 'bar'))).toEqual(expected);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

function comparison(scheme: 'light' | 'dark', markup: string, density = 'default'): HTMLElement {
  const region = document.createElement('section');
  region.dataset.kiTheme = 'onmars';
  region.dataset.kiColorScheme = scheme;
  region.dataset.kiDensity = density;
  region.innerHTML = markup;
  fixture.append(region);
  return region;
}

async function compareInput(scheme: 'light' | 'dark', density?: string) {
  const region = comparison(
    scheme,
    '<ki-input size="md" label="Reference field" value="dialog"></ki-input>',
    density,
  );
  const search = await mount('mode="docked" value="dialog"', '', region);
  const input = region.querySelector('ki-input');
  if (!input) throw new Error('Reference field is missing');
  const reference = page.getByRole('textbox', { name: 'Reference field' });
  await expect.element(reference).toBeVisible();
  await expect.element(searchbox()).toBeVisible();
  return { search, bar: part(search, 'bar'), reference, field: part(input, 'field') };
}

/**
 * Reduce motion once the compared parts are rendered, so every paint read is a
 * final frame. WebKit re-evaluates a component's shadow media queries only in
 * the shadow roots in the document when the preference changes: a field
 * mounted after the switch would still ease its fill.
 */
async function reduceMotionOn(...parts: Element[]): Promise<void> {
  await browser.emulateReducedMotion('reduce');
  await expect
    .poll(
      () => parts.map((part) => getComputedStyle(part).transitionDuration),
      mediaPreferencePollOptions,
    )
    .toEqual(parts.map(() => '0s'));
}

function paintOf(element: Element, ...properties: string[]): string[] {
  const style = getComputedStyle(element);
  return properties.map((property) => style.getPropertyValue(property));
}

const schemes = ['light', 'dark'] as const;
const densities = ['default', 'compact', 'touch'] as const;
const typography = ['font-size', 'font-weight', 'line-height'];
const radius = 'border-start-start-radius';

it.each(schemes)('S27 matches the small icon-button corner in %s', async (scheme) => {
  const region = comparison(
    scheme,
    '<ki-icon-button size="sm" label="Reference action" icon="x"></ki-icon-button>',
  );
  await mount(
    'mode="docked" value="dialog"',
    '<button type="button" slot="trailing">Voice search</button>',
    region,
  );
  const reference = page.getByRole('button', { name: 'Reference action' });
  const clear = page.getByRole('button', { name: 'Clear search' });
  await expect.element(reference).toBeVisible();
  await expect.element(clear).toBeVisible();
  const expected = paintOf(reference.element(), radius);
  expect(paintOf(clear.element(), radius)).toEqual(expected);
  expect(paintOf(page.getByRole('button', { name: 'Voice search' }).element(), radius)).toEqual(
    expected,
  );

  // The docked view's own action keeps the small corner too.
  await mount(
    'mode="docked" open',
    '<ki-search-suggestion recent>Tokens</ki-search-suggestion>',
    region,
  );
  const remove = page.getByRole('button', { name: 'Remove Tokens' });
  await expect.element(remove).toBeVisible();
  expect(paintOf(remove.element(), radius)).toEqual(expected);
});

it.each(schemes)('S28 matches the medium input hover fill and edge in %s', async (scheme) => {
  try {
    const { bar, reference, field } = await compareInput(scheme);
    await reduceMotionOn(field, bar);
    const paint = ['background-color', 'border-block-end-color'];
    const restingFill = getComputedStyle(field).backgroundColor;
    await reference.hover();
    const expected = paintOf(field, ...paint);
    expect(expected[0]).not.toBe(restingFill);
    await searchbox().hover();
    await expect.poll(() => paintOf(bar, ...paint)).toEqual(expected);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it.each(schemes)('S29 matches the medium input focused fill in %s', async (scheme) => {
  try {
    const { search, bar, reference, field } = await compareInput(scheme);
    await reduceMotionOn(field, bar);
    reference.element().focus();
    const expected = getComputedStyle(field).backgroundColor;
    query(search).focus();
    await expectShadowFocus(search, searchbox());
    expect(getComputedStyle(bar).backgroundColor).toBe(expected);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

it.each(schemes)('S30 matches the medium input value typography in %s', async (scheme) => {
  const { search, reference } = await compareInput(scheme);
  expect(paintOf(query(search), ...typography)).toEqual(
    paintOf(reference.element(), ...typography),
  );
});

it.each(schemes)(
  'S33 matches the large icon button in the onmars fullscreen view in %s',
  async (scheme) => {
    const region = comparison(
      scheme,
      '<ki-icon-button size="lg" label="Reference action" icon="x"></ki-icon-button>',
    );
    await mount('mode="fullscreen" value="dialog" open', '', region);
    const reference = page.getByRole('button', { name: 'Reference action' });
    await expect.element(reference).toBeVisible();
    const referenceGlyph = reference.element().querySelector('[part="icon"]');
    if (!referenceGlyph) throw new Error('Reference icon part is missing');
    const box = (element: Element): number[] => {
      const bounds = element.getBoundingClientRect();
      return [bounds.width, bounds.height];
    };
    const expected = {
      box: box(reference.element()),
      corner: paintOf(reference.element(), radius),
      glyph: box(referenceGlyph),
    };
    expect(expected.box).toEqual([48, 48]);
    // The collapsed bar stays in the tree behind the modal, so name the dialog's own actions.
    const dialog = page.getByRole('dialog', { name: 'Search Kimen' });
    for (const name of ['Back', 'Clear search']) {
      const action = dialog.getByRole('button', { name });
      await expect.element(action).toBeVisible();
      const glyph = action.element().querySelector('ki-icon');
      if (!glyph) throw new Error(`${name} glyph is missing`);
      expect({
        box: box(action.element()),
        corner: paintOf(action.element(), radius),
        glyph: box(glyph),
      }).toEqual(expected);
      const [width = 0, height = 0] = box(action.element());
      expect(Math.min(width, height)).toBeGreaterThanOrEqual(44);
    }
  },
);

describe.each(schemes)('onmars search in %s', (scheme) => {
  it.each(densities)(
    'S31 follows medium input height and padding at %s density',
    async (density) => {
      const { search, bar, reference, field } = await compareInput(scheme, density);
      const clear = page.getByRole('button', { name: 'Clear search' });
      await expect.element(clear).toBeVisible();
      const padding = ['padding-inline-start', 'padding-inline-end'];
      expect(bar.getBoundingClientRect().height).toBeCloseTo(field.getBoundingClientRect().height);
      expect(paintOf(bar, ...padding)).toEqual(paintOf(field, ...padding));
      expect(paintOf(query(search), ...padding)).toEqual(paintOf(reference.element(), ...padding));
      const target = clear.element().getBoundingClientRect();
      const minimum = density === 'touch' ? 44 : 24;
      expect(target.width).toBeGreaterThanOrEqual(minimum);
      expect(target.height).toBeGreaterThanOrEqual(minimum);
    },
  );

  it.each(densities)(
    'S32 follows menu item geometry and typography at %s density',
    async (density) => {
      const region = comparison(
        scheme,
        `
      <ki-button id="reference-menu-anchor">Actions</ki-button>
      <ki-menu anchor="reference-menu-anchor" open>
        <ki-menu-item value="reference">Reference option</ki-menu-item>
      </ki-menu>
    `,
        density,
      );
      await mount(
        'mode="docked" open',
        `
      <ki-search-suggestion value="dialog">Dialog</ki-search-suggestion>
      <ki-search-suggestion recent>Tokens</ki-search-suggestion>
    `,
        region,
      );
      const reference = page.getByRole('menuitem', { name: 'Reference option' });
      const option = page.getByRole('option', { name: 'Dialog' });
      const recent = page.getByRole('button', { name: 'Tokens', exact: true });
      await expect.element(reference).toBeVisible();
      await expect.element(option).toBeVisible();
      await expect.element(recent).toBeVisible();
      const geometry = [
        'padding-block-start',
        'padding-block-end',
        'padding-inline-start',
        'padding-inline-end',
        radius,
      ];
      const expected = reference.element();
      for (const row of [option.element(), recent.element()]) {
        expect(row.getBoundingClientRect().height).toBeCloseTo(
          expected.getBoundingClientRect().height,
        );
        expect(paintOf(row, ...geometry)).toEqual(paintOf(expected, ...geometry));
        expect(paintOf(row, ...typography)).toEqual(paintOf(expected, ...typography));
      }
      expect(paintOf(option.getByText('Dialog').element(), ...typography)).toEqual(
        paintOf(expected, ...typography),
      );
      expect(paintOf(recent.getByText('Tokens').element(), ...typography)).toEqual(
        paintOf(expected, ...typography),
      );
    },
  );
});

it.each(schemes)('retains Material 3 search styles inside an onmars %s region', async (scheme) => {
  await browser.emulateReducedMotion('reduce');
  try {
    const outer = comparison(scheme, '<section data-ki-theme="material3"></section>', 'compact');
    const region = outer.querySelector('section');
    if (!region) throw new Error('Material 3 region is missing');
    const search = await mount('mode="docked" value="dialog"', '', region);
    await expect.element(searchbox()).toBeVisible();
    const bar = part(search, 'bar');
    const restingFill = getComputedStyle(bar).backgroundColor;
    const clear = page.getByRole('button', { name: 'Clear search' });
    expect(bar.getBoundingClientRect().height).toBe(56);
    expect(paintOf(clear.element(), radius)).toEqual(paintOf(bar, radius));
    expect(getComputedStyle(query(search)).lineHeight).toBe(getComputedStyle(bar).lineHeight);
    await searchbox().hover();
    expect(getComputedStyle(bar).backgroundColor).toBe(restingFill);
    query(search).focus();
    await expectShadowFocus(search, searchbox());
    expect(getComputedStyle(bar).backgroundColor).toBe(restingFill);
  } finally {
    await browser.emulateReducedMotion(null);
  }
});

async function openGuideSearch() {
  await page.viewport(900, 600);
  fixture.innerHTML = reactGuideExample('<ki-search label="Find a subject"');
  const search = fixture.querySelector('ki-search');
  if (!search) throw new Error('Missing guide search host');
  const listener = record(search, 'ki-search');
  await page.getByRole('searchbox', { name: 'Find a subject' }).click();
  const field = page.getByRole('combobox', { name: 'Find a subject' });
  await expect.element(field).toBeVisible();
  return { search, field, listener };
}

it('S2: the React guide runs a clicked suggestion and keeps the view open', async () => {
  const { search, field, listener } = await openGuideSearch();
  const result = document.createElement('p');
  result.slot = 'results';
  result.textContent = 'Historical fiction guide';
  search.append(result);
  const publishedResult = page.getByText('Historical fiction guide', { exact: true });

  await expect.element(publishedResult).toBeVisible();
  await page.getByRole('option', { name: 'Historical fiction' }).click();
  expect(listener.mock.calls).toEqual([[{ value: 'historical fiction' }]]);
  await expect.element(field).toHaveValue('historical fiction');
  expect(search.open).toBe(true);
  await expect.element(publishedResult).toBeVisible();
});

it('S7: the React guide runs the active suggestion with Enter', async () => {
  const { listener } = await openGuideSearch();
  await userEvent.keyboard('{ArrowDown}');
  await expect
    .element(page.getByRole('option', { name: 'Science fiction' }))
    .toHaveAttribute('aria-selected', 'true');
  await userEvent.keyboard('{Enter}');
  expect(listener.mock.calls).toEqual([[{ value: 'science fiction' }]]);
});

it('S8: the React guide runs the typed query when no suggestion is active', async () => {
  const { field, listener } = await openGuideSearch();
  await field.fill('short stories');
  await expect.element(field).not.toHaveAttribute('aria-activedescendant');
  await userEvent.keyboard('{Enter}');
  expect(listener.mock.calls).toEqual([[{ value: 'short stories' }]]);
});
