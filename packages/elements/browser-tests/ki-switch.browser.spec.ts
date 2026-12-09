import material3Css from '@kimen/tokens/css/material3?raw';
import tokensCss from '@kimen/tokens/css?raw';
import { beforeAll, describe, expect, it } from 'vitest';
import { doubleClickText, expectDragSelectsText, expectNoTextSelection } from './text-selection';
import { commands, page, userEvent } from 'vitest/browser';

// @spec:008-ki-switch
// Real-browser tests consume the BUILT custom-elements output (what ships is
// what is asserted), never internals (Art. III). They live outside src/ so
// Stencil never compiles them; the build gate runs before type-aware gates.
import { defineCustomElement } from '../dist/components/ki-switch.js';
import { expectAccessible, parkPointer, settleEntryMotion } from './axe';
import { repaintedUnderForcedDark } from './color-scheme';
import { contrast, paintContrast, parseColor } from './contracts';
import { partDisplayAtFirstRender } from './first-render';
import { moveToNewParent } from './reconnect';

type KiSwitchElement = HTMLElement & {
  checked: boolean;
  disabled: boolean;
  value?: string;
};

const STYLE_ID = 'ki-switch-browser-token-style';
const MATERIAL3_STYLE_ID = 'ki-switch-browser-material3-token-style';
const defineKiSwitchElement: () => void = defineCustomElement;

beforeAll(() => {
  defineKiSwitchElement();
  ensureTokens();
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

function cleanup(): void {
  document.body.replaceChildren();
  document.documentElement.removeAttribute('dir');
  document.documentElement.removeAttribute('data-ki-theme');
  document.documentElement.removeAttribute('data-ki-color-scheme');
}

function ensureMaterial3Tokens(): void {
  if (document.getElementById(MATERIAL3_STYLE_ID)) {
    return;
  }

  const style = document.createElement('style');
  style.id = MATERIAL3_STYLE_ID;
  style.textContent = material3Css;
  document.head.append(style);
}

async function waitForHydration(el: KiSwitchElement): Promise<void> {
  await customElements.whenDefined('ki-switch');
  const deadline = Date.now() + 2000;
  while (!el.shadowRoot?.querySelector('input') && Date.now() < deadline) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
}

async function mount(attrs = '', label = 'Email notifications'): Promise<KiSwitchElement> {
  cleanup();
  const el = document.createElement('ki-switch') as KiSwitchElement;
  el.innerHTML = `<span id="label-text">${label}</span>`;
  for (const attr of attrs.split(/\s+/u).filter(Boolean)) {
    const [name, value] = attr.split('=');
    if (name) {
      el.setAttribute(name, value?.replace(/^"|"$/gu, '') ?? '');
    }
  }
  document.body.append(el);
  await waitForHydration(el);
  return el;
}

async function mountInForm(
  attrs = '',
  fieldsetDisabled = false,
): Promise<{
  form: HTMLFormElement;
  el: KiSwitchElement;
}> {
  cleanup();
  const form = document.createElement('form');
  const fieldset = document.createElement('fieldset');
  fieldset.disabled = fieldsetDisabled;
  const el = document.createElement('ki-switch') as KiSwitchElement;
  el.textContent = 'Newsletter';
  for (const attr of attrs.split(/\s+/u).filter(Boolean)) {
    const [name, value] = attr.split('=');
    if (name) {
      el.setAttribute(name, value?.replace(/^"|"$/gu, '') ?? '');
    }
  }
  fieldset.append(el);
  form.append(fieldset);
  document.body.append(form);
  await waitForHydration(el);
  return { form, el };
}

function formValue(form: HTMLFormElement, name: string): FormDataEntryValue | null {
  return new FormData(form).get(name);
}

function internalInput(el: KiSwitchElement): HTMLInputElement {
  const input = el.shadowRoot?.querySelector('input[type="checkbox"][role="switch"]');
  expect(input).toBeInstanceOf(HTMLInputElement);
  return input as HTMLInputElement;
}

function trackPart(el: KiSwitchElement): HTMLElement {
  const track = el.shadowRoot?.querySelector('[part="track"]');
  expect(track).toBeInstanceOf(HTMLElement);
  return track as HTMLElement;
}

function thumbPart(el: KiSwitchElement): HTMLElement {
  const thumb = el.shadowRoot?.querySelector('[part="thumb"]');
  expect(thumb).toBeInstanceOf(HTMLElement);
  return thumb as HTMLElement;
}

function labelPart(el: KiSwitchElement): HTMLElement {
  const label = el.shadowRoot?.querySelector('[part="label"]');
  expect(label).toBeInstanceOf(HTMLElement);
  return label as HTMLElement;
}

function glyphOf(el: KiSwitchElement, kind: 'check' | 'dash'): SVGElement {
  const glyph = el.shadowRoot?.querySelector(`.glyph-${kind}`);
  expect(glyph).toBeInstanceOf(SVGElement);
  return glyph as SVGElement;
}

function paintedGlyphColor(glyph: SVGElement): string {
  const { color, opacity } = getComputedStyle(glyph);
  return opacity === '0' ? 'rgba(0, 0, 0, 0)' : color;
}

/** The computed box-shadow an element gets from `value` in the same context. */
function shadowProbe(context: HTMLElement, value: string): () => string {
  const probe = document.createElement('span');
  probe.style.boxShadow = value;
  context.append(probe);
  return () => getComputedStyle(probe).boxShadow;
}

const themeGlyphs = [
  { attrs: 'checked', kind: 'check', token: '--ki-switch-glyph-checked', color: 'rgb(6, 47, 92)' },
  { attrs: '', kind: 'dash', token: '--ki-switch-glyph-unchecked', color: 'rgb(53, 29, 80)' },
  {
    attrs: 'checked disabled',
    kind: 'check',
    token: '--ki-switch-glyph-disabled',
    color: 'rgb(32, 66, 37)',
  },
  {
    attrs: 'disabled',
    kind: 'dash',
    token: '--ki-switch-glyph-disabled',
    color: 'rgb(32, 66, 37)',
  },
] as const;

/** The colour `value` computes to in the page's current scheme. */
function colorOf(value: string): string {
  const probe = document.createElement('span');
  probe.style.color = value;
  document.body.append(probe);
  const { color } = getComputedStyle(probe);
  probe.remove();
  return color;
}

/** A translucent paint composited over an opaque page colour. */
function laidOver(paint: string, page: string): ReturnType<typeof parseColor> {
  const top = parseColor(paint);
  const ground = parseColor(page);
  const mix = (front: number, back: number): number => front * top.a + back * (1 - top.a);
  return { a: 1, b: mix(top.b, ground.b), g: mix(top.g, ground.g), r: mix(top.r, ground.r) };
}

/** Forces a scheme and lets the track's colour cross-fade settle. */
async function forceScheme(scheme: 'dark' | 'light'): Promise<void> {
  document.documentElement.setAttribute('data-ki-color-scheme', scheme);
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await new Promise((resolve) => requestAnimationFrame(resolve));
  await settleEntryMotion();
}

/** Resolves a token to its computed value through a probe element. */
function baseOf(el: KiSwitchElement): HTMLElement {
  const base = el.shadowRoot?.querySelector('.base');
  expect(base).toBeInstanceOf(HTMLElement);
  return base as HTMLElement;
}

function eventCounts(el: KiSwitchElement): { input: () => number; change: () => number } {
  let input = 0;
  let change = 0;
  el.addEventListener('input', (event) => {
    if (event.composed) {
      input += 1;
    }
  });
  el.addEventListener('change', (event) => {
    if (event.composed) {
      change += 1;
    }
  });

  return {
    input: () => input,
    change: () => change,
  };
}

describe('ki-switch in a real browser', () => {
  it('S1 toggling the switch turns it on with exactly one composed input and change event', async () => {
    const el = await mount();
    const counts = eventCounts(el);

    await userEvent.click(internalInput(el), { force: true }).catch(() => undefined);

    expect(el.checked).toBe(true);
    expect(counts.input()).toBe(1);
    expect(counts.change()).toBe(1);
  });

  it('S25 a script click toggles the switch like a native checkbox, then reports one input and one change', async () => {
    const { form, el } = await mountInForm('name="newsletter"');
    const events: string[] = [];
    for (const type of ['click', 'input', 'change']) {
      el.addEventListener(type, () => {
        events.push(`${type}:${String(el.checked)}`);
      });
    }

    el.click();

    // The state flips before the events, and each event reaches the page once,
    // in the order a native checkbox's click() produces them.
    expect(el.checked).toBe(true);
    expect(formValue(form, 'newsletter')).toBe('on');
    expect(events.filter((entry) => !entry.startsWith('click'))).toEqual([
      'input:true',
      'change:true',
    ]);
    expect(events.filter((entry) => entry.startsWith('click'))).toHaveLength(1);
    await expect.element(page.getByRole('switch', { name: 'Newsletter' })).toBeChecked();

    el.click();

    expect(el.checked).toBe(false);
    expect(formValue(form, 'newsletter')).toBeNull();
  });

  it('S25 a script click on a disabled switch changes nothing and reports nothing', async () => {
    const el = await mount('disabled');
    const counts = eventCounts(el);

    el.click();

    expect(el.checked).toBe(false);
    expect(counts.input()).toBe(0);
    expect(counts.change()).toBe(0);
  });

  it('S25 activating an outer label toggles the switch once', async () => {
    cleanup();
    document.body.innerHTML = `<label id="outer">Outer label <ki-switch>Email notifications</ki-switch></label>`;
    const el = document.querySelector('ki-switch') as KiSwitchElement;
    await waitForHydration(el);
    const counts = eventCounts(el);

    (document.getElementById('outer') as HTMLLabelElement).click();

    expect(el.checked).toBe(true);
    expect(counts.input()).toBe(1);
    expect(counts.change()).toBe(1);
  });

  it('S2 toggling the switch again turns it off', async () => {
    const el = await mount('checked');

    await userEvent.click(internalInput(el), { force: true }).catch(() => undefined);

    expect(el.checked).toBe(false);
  });

  it('S1 turning the switch on from script reports no input or change event', async () => {
    const el = await mount();
    const counts = eventCounts(el);

    el.checked = true;

    await expect.element(page.getByRole('switch', { name: 'Email notifications' })).toBeChecked();
    expect(counts.input()).toBe(0);
    expect(counts.change()).toBe(0);
  });

  it('S3 a disabled switch does not toggle and reports no state change', async () => {
    const el = await mount('disabled');
    const counts = eventCounts(el);

    await userEvent.click(internalInput(el), { force: true }).catch(() => undefined);

    expect(el.checked).toBe(false);
    expect(counts.input()).toBe(0);
    expect(counts.change()).toBe(0);
  });

  it('S17 clicking the slotted label toggles the switch with exactly one change event', async () => {
    const el = await mount();
    const counts = eventCounts(el);
    const labelText = page.getByText('Email notifications');

    await labelText.click();

    expect(el.checked).toBe(true);
    expect(counts.change()).toBe(1);
  });

  it('S4 checked="maybe" renders on and toggles normally in a real browser', async () => {
    const el = await mount('checked="maybe"');

    expect(el.checked).toBe(true);
    await userEvent.click(internalInput(el));
    expect(el.checked).toBe(false);
  });

  it('S27 clears checked after the switch moves to another parent', async () => {
    const el = await mount('checked');
    const input = internalInput(el);

    moveToNewParent(el);
    el.setAttribute('checked', 'false');

    await expect.poll(() => el.checked).toBe(false);
    await expect.poll(() => input.checked).toBe(false);
  });

  it('S5 Tab reaches the switch and its focus indication is visible', async () => {
    const el = await mount();
    internalInput(el).blur();
    el.blur();
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const track = trackPart(el);
    const before = getComputedStyle(track);

    await userEvent.tab();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    const after = getComputedStyle(track);
    expect(document.activeElement).toBe(el);
    expect(el.shadowRoot?.activeElement).toBe(internalInput(el));
    expect([before.outlineStyle, before.outlineColor, before.boxShadow]).toBeDefined();
    expect(after.outlineStyle).toBe('solid');
    expect(after.outlineColor).not.toBe('rgba(0, 0, 0, 0)');
  });

  it('S6 Space toggles the focused switch and Enter remains inert', async () => {
    const el = await mount();

    await userEvent.tab();
    await userEvent.keyboard('{Enter}');
    expect(el.checked).toBe(false);

    await userEvent.keyboard(' ');
    expect(el.checked).toBe(true);
  });

  it('S20 Tab skips a disabled switch and lands on the following button', async () => {
    cleanup();
    const el = document.createElement('ki-switch') as KiSwitchElement;
    el.disabled = true;
    el.textContent = 'Email notifications';
    const button = document.createElement('button');
    button.tabIndex = 0;
    button.textContent = 'Next';
    document.body.append(el, button);
    await waitForHydration(el);

    await userEvent.tab();

    expect(document.activeElement).toBe(button);
  });

  it('S7 exposes a switch named Email notifications in the off state', async () => {
    await mount();
    const control = page.getByRole('switch', { name: 'Email notifications' });

    await expect.element(control).not.toBeChecked();
  });

  it('S8 exposes the on state after a user toggle', async () => {
    const el = await mount();
    const control = page.getByRole('switch', { name: 'Email notifications' });

    await userEvent.click(internalInput(el));

    await expect.element(control).toBeChecked();
  });

  it('S9 exposes disabled switches as unavailable', async () => {
    await mount('disabled');
    const control = page.getByRole('switch', { name: 'Email notifications' });

    await expect.element(control).toBeDisabled();
  });

  it('S7 S9 keeps the rendered pointer target at least 24 by 24 CSS pixels', async () => {
    const el = await mount();
    const rect = el.getBoundingClientRect();

    expect(rect.width).toBeGreaterThanOrEqual(24);
    expect(rect.height).toBeGreaterThanOrEqual(24);
  });

  it('S7 S8 S9 has zero axe violations across checked and disabled states', async () => {
    cleanup();
    const main = document.createElement('main');
    document.body.append(main);
    for (const checked of [false, true]) {
      for (const disabled of [false, true]) {
        const el = document.createElement('ki-switch') as KiSwitchElement;
        el.textContent = `Email notifications ${String(checked)} ${String(disabled)}`;
        if (checked) {
          el.setAttribute('checked', '');
        }
        if (disabled) {
          el.setAttribute('disabled', '');
        }
        main.append(el);
        await waitForHydration(el);
      }
    }

    await expectAccessible(document.body);
  });

  it('S10 submitted FormData contains newsletter=on when the switch is on', async () => {
    const { form } = await mountInForm('name="newsletter" checked');

    expect(formValue(form, 'newsletter')).toBe('on');
  });

  it('S11 submitted FormData omits newsletter when the switch is off', async () => {
    const { form } = await mountInForm('name="newsletter"');

    expect(formValue(form, 'newsletter')).toBeNull();
  });

  it('S1 exposes the current checked and form value during the composed input event', async () => {
    const { form, el } = await mountInForm('name="newsletter"');
    let checkedDuringInput: boolean | undefined;
    let formValueDuringInput: FormDataEntryValue | null | undefined;
    el.addEventListener('input', () => {
      checkedDuringInput = el.checked;
      formValueDuringInput = formValue(form, 'newsletter');
    });

    await userEvent.click(internalInput(el), { force: true }).catch(() => undefined);

    expect(checkedDuringInput).toBe(true);
    expect(formValueDuringInput).toBe('on');
  });

  it('S12 resetting restores an initially on switch after it was toggled off', async () => {
    const { form, el } = await mountInForm('name="newsletter" checked');

    await userEvent.click(internalInput(el), { force: true }).catch(() => undefined);
    expect(el.checked).toBe(false);
    form.reset();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(el.checked).toBe(true);
  });

  it('S21 resetting restores an initially off switch after it was toggled on', async () => {
    const { form, el } = await mountInForm('name="newsletter"');

    await userEvent.click(internalInput(el), { force: true }).catch(() => undefined);
    expect(el.checked).toBe(true);
    form.reset();
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(el.checked).toBe(false);
  });

  it('S13 a switch inside disabled fieldset stays unchanged and contributes nothing', async () => {
    const { form, el } = await mountInForm('name="newsletter" checked', true);

    await userEvent.click(internalInput(el), { force: true }).catch(() => undefined);

    expect(el.checked).toBe(true);
    expect(formValue(form, 'newsletter')).toBeNull();
  });

  // Review round 1: a fieldset-disabled switch must ALSO look disabled. The
  // FACE host matches :host(:disabled) under fieldset ancestry — observed
  // through the label cursor, which the disabled rule flips from pointer to
  // default (an enabled switch would keep the pointer affordance on an inert
  // control before the fix).
  it('S13 a fieldset-disabled switch adopts the disabled affordance', async () => {
    const enabled = await mount('name="newsletter"');
    const enabledCursor = getComputedStyle(internalInput(enabled)).cursor;

    const directly = await mount('name="newsletter" disabled');
    const directlyCursor = getComputedStyle(internalInput(directly)).cursor;

    const { el } = await mountInForm('name="newsletter"', true);
    const fieldsetCursor = getComputedStyle(internalInput(el)).cursor;

    expect(enabledCursor).toBe('pointer');
    expect(directlyCursor).toBe('default');
    expect(fieldsetCursor, 'fieldset-disabled must match directly-disabled').toBe(directlyCursor);
  });

  it('S18 value="weekly" submits newsletter=weekly when on', async () => {
    const { form } = await mountInForm('name="newsletter" value="weekly" checked');

    expect(formValue(form, 'newsletter')).toBe('weekly');
  });

  it('S18 a value changed after render is the one submitted', async () => {
    const { form, el } = await mountInForm('name="newsletter" value="daily" checked');

    el.value = 'weekly';

    await expect.poll(() => formValue(form, 'newsletter')).toBe('weekly');
  });

  it('S15 honors a forced dark scheme: the off track and its thumb repaint', async () => {
    const el = await mount();

    expect(await repaintedUnderForcedDark(el)).toEqual(expect.arrayContaining(['track', 'thumb']));
  });

  it('S36 the dark off thumb clears 3:1 against its track on the page and dialog surfaces', async () => {
    const el = await mount();
    await parkPointer();
    await forceScheme('light');
    expect(getComputedStyle(thumbPart(el)).backgroundColor).toBe(colorOf('var(--ki-surface-s0)'));

    await forceScheme('dark');
    const rest = {
      thumb: getComputedStyle(thumbPart(el)).backgroundColor,
      track: getComputedStyle(trackPart(el)).backgroundColor,
    };
    const hover = {
      thumb: colorOf('var(--ki-switch-unchecked-hover-thumb)'),
      track: colorOf('var(--ki-switch-unchecked-hover-track)'),
    };
    expect(rest.thumb).toBe(colorOf('var(--ki-text-low-em)'));
    // Like the token sweep of the switch glyphs, the track is laid on the
    // page or dialog surface; the decorative well under it is not counted.
    for (const surface of ['s0', 's1', 's2']) {
      const page = colorOf(`var(--ki-surface-${surface})`);
      for (const [state, { thumb, track }] of Object.entries({ rest, hover })) {
        expect(
          contrast(parseColor(thumb), laidOver(track, page)),
          `${state} thumb on surface ${surface}`,
        ).toBeGreaterThanOrEqual(3);
      }
    }

    const disabled = await mount('disabled');
    await forceScheme('dark');
    expect(getComputedStyle(thumbPart(disabled)).backgroundColor).toBe(
      colorOf('var(--ki-surface-s4)'),
    );
  });

  it('S14 material3 restyles the checked and unchecked tracks without markup changes', async () => {
    const onmarsOff = await mount();
    const markup = onmarsOff.outerHTML;
    const onmarsOffTrack = getComputedStyle(trackPart(onmarsOff)).backgroundColor;
    const onmarsOnTrack = getComputedStyle(trackPart(await mount('checked'))).backgroundColor;

    ensureMaterial3Tokens();
    // mount() starts from a clean document, so the theme is declared after it.
    const inMaterial3 = async (attrs = ''): Promise<KiSwitchElement> => {
      const el = await mount(attrs);
      document.documentElement.setAttribute('data-ki-theme', 'material3');
      await settleEntryMotion();
      return el;
    };

    const materialOff = await inMaterial3();
    expect(materialOff.outerHTML).toBe(markup);
    expect(getComputedStyle(trackPart(materialOff)).backgroundColor).not.toBe(onmarsOffTrack);
    const materialOn = await inMaterial3('checked');
    expect(getComputedStyle(trackPart(materialOn)).backgroundColor).not.toBe(onmarsOnTrack);
  });

  it('S7 keeps MarsUI md pointer geometry: 22x18 thumb in a 40x22 track with its dark shadow', async () => {
    const el = await mount();
    const track = trackPart(el);
    const thumb = thumbPart(el);
    const trackRect = track.getBoundingClientRect();
    const thumbRect = thumb.getBoundingClientRect();

    // Figma md: track 40x22, pointer 22x18 — wider than tall.
    expect(trackRect.width).toBeCloseTo(40, 0);
    expect(trackRect.height).toBeCloseTo(22, 0);
    expect(thumbRect.width).toBeCloseTo(22, 0);
    expect(thumbRect.height).toBeCloseTo(18, 0);

    // Small_dark_shadow (0/2/3/-1.5 Elevation/shadow_dark) rides the thumb in
    // every state — it is what separates the dark-scheme thumb from the track.
    const shadow = getComputedStyle(thumb).boxShadow;
    expect(shadow).not.toBe('none');
    expect(shadow).toContain('0px 2px 3px -1.5px');
  });

  // Toggle master, md (10023:1368): a 48x28 control (Space/14xl x Space/9xl)
  // whose Base well, 46x28 with Radius/small-component/md, holds the 40x22
  // track 3px in; the Pointer is 22x18 with Radius/small-component/xs.
  it('S7 draws the pointer as the master rounded rectangle, not a pill', async () => {
    const el = await mount();

    expect(getComputedStyle(thumbPart(el)).borderTopLeftRadius).toBe('6px');
  });

  it('S7 seats the track in the master Base well: 46x28, radius 10, 3px around the track', async () => {
    const el = await mount();
    const well = getComputedStyle(trackPart(el), '::before');

    expect(well.width).toBe('46px');
    expect(well.height).toBe('28px');
    expect(well.borderTopLeftRadius).toBe('10px');
    expect(well.backgroundImage).toContain('linear-gradient(');
  });

  it('S7 sets the label 12px past the 48px control: 16px from the track (Toggle-label 10101:3996)', async () => {
    const el = await mount();
    const track = trackPart(el).getBoundingClientRect();
    const label = labelPart(el).getBoundingClientRect();

    expect(label.left - track.right).toBeCloseTo(16, 0);
  });

  it('S8 places the checked thumb at the inline-end inset via transform travel', async () => {
    const el = await mount('checked');
    const trackRect = trackPart(el).getBoundingClientRect();
    const thumbRect = thumbPart(el).getBoundingClientRect();

    // Checked LTR: thumb rests 2px inset + 1px border from the track's right
    // edge (tolerance for subpixel rounding).
    expect(Math.abs(trackRect.right - thumbRect.right - 3)).toBeLessThanOrEqual(1.5);
    expect(getComputedStyle(thumbPart(el)).translate).not.toBe('none');
  });

  it('S7 sets the Toggle_label md typography: 15/24 medium, legible on the page', async () => {
    const el = await mount();
    const label = getComputedStyle(labelPart(el));

    expect(label.fontSize).toBe('15px');
    expect(label.lineHeight).toBe('24px');
    expect(label.fontWeight).toBe('500');
    expect(
      paintContrast(label.color, getComputedStyle(document.body).backgroundColor),
    ).toBeGreaterThanOrEqual(4.5);
  });

  it('S7 S9 shows the check glyph only when on and the dash only when off and disabled', async () => {
    const rest = await mount();
    expect(getComputedStyle(glyphOf(rest, 'check')).opacity).toBe('0');
    expect(
      paintContrast(
        paintedGlyphColor(glyphOf(rest, 'dash')),
        getComputedStyle(thumbPart(rest)).backgroundColor,
      ),
    ).toBe(1);

    const on = await mount('checked');
    expect(getComputedStyle(glyphOf(on, 'check')).opacity).toBe('1');
    expect(getComputedStyle(glyphOf(on, 'dash')).opacity).toBe('0');
    // The ON check reads against the thumb it is drawn on (WCAG 1.4.11).
    const enabledInk = getComputedStyle(glyphOf(on, 'check')).color;
    expect(
      paintContrast(enabledInk, getComputedStyle(thumbPart(on)).backgroundColor),
    ).toBeGreaterThanOrEqual(3);

    const offDisabled = await mount('disabled');
    expect(getComputedStyle(glyphOf(offDisabled, 'dash')).opacity).toBe('1');
    expect(getComputedStyle(glyphOf(offDisabled, 'check')).opacity).toBe('0');
    const disabledDashInk = getComputedStyle(glyphOf(offDisabled, 'dash')).color;

    const onDisabled = await mount('checked disabled');
    expect(getComputedStyle(glyphOf(onDisabled, 'check')).opacity).toBe('1');
    expect(getComputedStyle(glyphOf(onDisabled, 'dash')).opacity).toBe('0');
    // Disabled glyphs share one muted ink, distinct from the enabled check.
    const disabledCheckInk = getComputedStyle(glyphOf(onDisabled, 'check')).color;
    expect(disabledCheckInk).toBe(disabledDashInk);
    expect(disabledCheckInk).not.toBe(enabledInk);
  });

  it.each(themeGlyphs)(
    'S23 paints the $kind glyph with $token on a switch with "$attrs"',
    async ({ attrs, kind, token, color }) => {
      const el = await mount(attrs);
      const theme = document.createElement('div');
      theme.style.setProperty(token, color);
      el.before(theme);
      theme.append(el);
      const glyph = glyphOf(el, kind);

      await expect.poll(() => getComputedStyle(glyph).color).toBe(color);
      await expect.poll(() => getComputedStyle(glyph).opacity).toBe('1');
    },
  );

  it.each([
    '--ki-switch-glyph-checked',
    '--ki-switch-glyph-unchecked',
    '--ki-switch-glyph-disabled',
  ])('S24 hides only the glyphs controlled by %s', async (hiddenToken) => {
    cleanup();
    const theme = document.createElement('div');
    for (const { token, color } of themeGlyphs) {
      theme.style.setProperty(token, color);
    }
    theme.innerHTML = themeGlyphs
      .map(({ attrs }) => `<ki-switch ${attrs}>Notifications</ki-switch>`)
      .join('');
    document.body.append(theme);
    const switches = theme.querySelectorAll<KiSwitchElement>('ki-switch');
    await Promise.all(Array.from(switches, waitForHydration));

    theme.style.setProperty(hiddenToken, 'transparent');

    await expect
      .poll(() =>
        themeGlyphs.map(({ kind }, index) =>
          paintedGlyphColor(glyphOf(switches.item(index), kind)),
        ),
      )
      .toEqual(
        themeGlyphs.map(({ token, color }) => (token === hiddenToken ? 'rgba(0, 0, 0, 0)' : color)),
      );
  });

  it.each([
    { attrs: '', shadow: 'none' },
    { attrs: 'checked', shadow: '0 0 0 2px rgb(6, 47, 92)' },
  ])(
    'S26 a theme setting --ki-switch-thumb-shadow to "$shadow" restyles the thumb of a switch with "$attrs"',
    async ({ attrs, shadow }) => {
      cleanup();
      const theme = document.createElement('div');
      theme.style.setProperty('--ki-switch-thumb-shadow', shadow);
      theme.innerHTML = `<ki-switch ${attrs}>Notifications</ki-switch>`;
      document.body.append(theme);
      const el = theme.querySelector('ki-switch') as KiSwitchElement;
      await waitForHydration(el);
      const expected = shadowProbe(theme, shadow);

      // Only the switch token moved: the shared effect is still the shipped one.
      const effect = '--ki-effect-small-dark-shadow';
      expect(getComputedStyle(theme).getPropertyValue(effect)).toBe(
        getComputedStyle(document.documentElement).getPropertyValue(effect),
      );
      await expect.poll(() => getComputedStyle(thumbPart(el)).boxShadow).toBe(expected());
    },
  );

  it('S14 S26 the thumb shadow defaults to the shared small dark shadow in onmars and material3', async () => {
    const onmars = await mount('checked');
    const onmarsEffect = shadowProbe(document.body, 'var(--ki-effect-small-dark-shadow)');
    expect(getComputedStyle(thumbPart(onmars)).boxShadow).toBe(onmarsEffect());
    expect(onmarsEffect()).not.toBe('none');

    ensureMaterial3Tokens();
    const material = await mount('checked');
    document.documentElement.setAttribute('data-ki-theme', 'material3');
    await settleEntryMotion();
    const materialEffect = shadowProbe(document.body, 'var(--ki-effect-small-dark-shadow)');
    expect(getComputedStyle(thumbPart(material)).boxShadow).toBe(materialEffect());
  });

  it('S16 mirrors label order and on-state thumb travel under RTL', async () => {
    cleanup();
    document.documentElement.setAttribute('dir', 'rtl');
    const el = document.createElement('ki-switch') as KiSwitchElement;
    el.setAttribute('checked', '');
    el.textContent = 'Email notifications';
    document.body.append(el);
    await waitForHydration(el);
    await new Promise((resolve) => requestAnimationFrame(resolve));
    const track = trackPart(el);
    const thumb = el.shadowRoot?.querySelector('[part="thumb"]');
    const label = el.shadowRoot?.querySelector('[part="label"]');
    expect(thumb).toBeInstanceOf(HTMLElement);
    expect(label).toBeInstanceOf(HTMLElement);

    const trackRect = track.getBoundingClientRect();
    const thumbRect = (thumb as HTMLElement).getBoundingClientRect();
    const labelRect = (label as HTMLElement).getBoundingClientRect();

    expect(trackRect.left).toBeGreaterThan(labelRect.left);
    expect(Math.abs(thumbRect.left - trackRect.left)).toBeLessThanOrEqual(8);
  });
});

describe('ki-switch boolean attributes', () => {
  it('S27 disabled="false" leaves the switch operable', async () => {
    const el = await mount('disabled="false"');
    const counts = eventCounts(el);
    expect(internalInput(el).disabled).toBe(false);

    await userEvent.click(internalInput(el));
    expect(el.checked).toBe(true);
    expect(counts.change()).toBe(1);
  });

  it('turning the switch off by property survives another attribute written in the same tick', async () => {
    const el = await mount('checked');
    expect(el.checked).toBe(true);

    el.checked = false;
    el.setAttribute('disabled', '');
    await new Promise((resolve) => requestAnimationFrame(resolve));
    await new Promise((resolve) => requestAnimationFrame(resolve));

    expect(el.checked).toBe(false);
    expect(internalInput(el).checked).toBe(false);
    expect(el.hasAttribute('checked')).toBe(false);
    expect(el.disabled).toBe(true);
  });
});

const switchBrowser = commands as unknown as {
  ariaSnapshot: (selector: string) => Promise<string>;
  emulateReducedMotion: (mode: 'reduce' | null) => Promise<void>;
};

it('S28 keeps the base at full width and its empty error line below the row', async () => {
  const el = await mount();
  el.style.display = 'block';
  el.style.inlineSize = '559px';
  const row = baseOf(el).getBoundingClientRect();
  const field = el.getBoundingClientRect();
  const error = el.shadowRoot?.querySelector('[part="error"]')?.getBoundingClientRect();

  expect(row.width).toBeCloseTo(field.width);
  expect(error?.top).toBeGreaterThanOrEqual(row.bottom);
});

it.each(['ltr', 'rtl'] as const)(
  'S28 aligns the value at the inline end and stacks messages (%s)',
  async (dir) => {
    const el = await mount();
    document.documentElement.dir = dir;
    const grid = document.createElement('div');
    grid.style.cssText = 'display: grid; inline-size: 559px';
    el.before(grid);
    grid.append(el);
    const value = document.createElement('span');
    value.slot = 'end';
    value.textContent = 'On';
    el.append(value);
    el.setAttribute('help-text', 'Get receipts and account updates');

    try {
      const help = page.getByText('Get receipts and account updates');
      await expect.element(help).toBeVisible();
      const row = baseOf(el).getBoundingClientRect();
      const field = el.getBoundingClientRect();
      const end = dir === 'rtl' ? 'left' : 'right';
      expect(row.width).toBeCloseTo(field.width);
      expect(value.getBoundingClientRect()[end]).toBeCloseTo(field[end]);
      const helpPart = el.shadowRoot?.querySelector('[part="help"]');
      expect(helpPart?.getBoundingClientRect().top).toBeGreaterThanOrEqual(row.bottom);

      el.setAttribute('custom-error', 'Enter an email address first');
      await expect.element(page.getByText('Enter an email address first')).toBeVisible();
      await expect.element(help).not.toBeInTheDocument();
      const errorPart = el.shadowRoot?.querySelector('[part="error"]');
      expect(errorPart?.getBoundingClientRect().top).toBeGreaterThanOrEqual(row.bottom);
    } finally {
      cleanup();
    }
  },
);

it('S33 fits an unlabelled switch into its minimum inline target', async () => {
  const el = await mount();
  el.setAttribute('aria-label', 'Email notifications');
  el.replaceChildren('  ');
  await expect.element(page.getByRole('switch', { name: 'Email notifications' })).toBeVisible();

  const minTarget = document.createElement('span');
  minTarget.style.cssText = 'position: absolute; inline-size: var(--ki-switch-min-target)';
  el.after(minTarget);

  await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(48);
  expect(el.getBoundingClientRect().width).toBeCloseTo(minTarget.getBoundingClientRect().width);
  expect(getComputedStyle(labelPart(el)).display).toBe('none');
});

it('S34 restores and collapses spacing as the switch label slot changes', async () => {
  const el = await mount();
  el.replaceChildren();
  const label = labelPart(el);
  await expect.poll(() => getComputedStyle(label).display).toBe('none');
  const bareWidth = el.getBoundingClientRect().width;

  const content = document.createElement('span');
  content.textContent = 'Email notifications';
  el.append(content);
  await expect.element(page.getByRole('switch', { name: 'Email notifications' })).toBeVisible();
  expect(el.getBoundingClientRect().width).toBeGreaterThan(
    bareWidth + content.getBoundingClientRect().width,
  );

  content.remove();
  await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(bareWidth);
});

it('S34 lays out a slotted label from the first render', async () => {
  cleanup();
  const el = document.createElement('ki-switch') as KiSwitchElement;
  el.textContent = 'Email notifications';
  const firstRender = partDisplayAtFirstRender(el, 'label');
  document.body.append(el);

  expect(await firstRender).not.toBe('none');
});

it('S34 follows text edits to the label slot, including after a move', async () => {
  const el = await mount();
  const text = document.createTextNode(' ');
  el.replaceChildren(text);
  const label = labelPart(el);
  await expect.poll(() => getComputedStyle(label).display).toBe('none');
  const bareWidth = el.getBoundingClientRect().width;

  // Lit, Angular and a hand-written `node.data = …` update an assigned text
  // node in place, which fires no slotchange.
  text.data = 'Email notifications';
  await expect.poll(() => getComputedStyle(label).display).not.toBe('none');
  await expect.element(page.getByRole('switch', { name: 'Email notifications' })).toBeVisible();
  const labelled = el.getBoundingClientRect().width;
  expect(labelled).toBeGreaterThan(bareWidth);

  moveToNewParent(el);
  text.data = '';
  await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(bareWidth);
  text.data = 'Email notifications';
  await expect.poll(() => el.getBoundingClientRect().width).toBeCloseTo(labelled);
});

it('S28 keeps an inline switch at its intrinsic width', async () => {
  const el = await mount();
  document.body.style.inlineSize = '559px';
  try {
    const row = baseOf(el).getBoundingClientRect();
    expect(row.width).toBeCloseTo(el.getBoundingClientRect().width);
    expect(row.width).toBeLessThan(document.body.getBoundingClientRect().width);
  } finally {
    document.body.style.removeProperty('inline-size');
  }
});

it('S29 exposes the label as the switch name and the value as separate content', async () => {
  const el = await mount();
  const value = document.createElement('span');
  value.slot = 'end';
  value.textContent = 'On';
  el.append(value);

  await expect
    .element(page.getByRole('switch', { name: 'Email notifications', exact: true }))
    .toBeVisible();
  await expect.element(page.getByText('On', { exact: true })).toBeVisible();
  expect(await switchBrowser.ariaSnapshot('ki-switch')).toMatch(/(?:text|generic): [^\n]*\bOn\b/u);
  await userEvent.click(value);
  expect(el.checked).toBe(false);
  const label = page.getByText('Email notifications', { exact: true });
  await label.click();
  expect(el.checked).toBe(true);
});

it.each([
  ['md', '--ki-switch-label-'],
  ['lg', '--ki-switch-lg-label-'],
  ['xl', '--ki-switch-xl-label-'],
])('S30 sizes the %s label independently', async (size, prefix) => {
  await switchBrowser.emulateReducedMotion('reduce');
  try {
    const el = await mount(`size="${size}"`);
    el.style.setProperty(`${prefix}font-size`, '19px');
    el.style.setProperty(`${prefix}line-height`, '31px');

    const paint = getComputedStyle(labelPart(el));
    expect(paint.fontSize).toBe('19px');
    expect(paint.lineHeight).toBe('31px');
  } finally {
    await switchBrowser.emulateReducedMotion(null);
  }
});

it('S31 double-clicking a switch label toggles it twice without selecting text', async () => {
  const control = await mount();
  const changes: boolean[] = [];
  control.addEventListener('change', () => changes.push(control.checked));
  await doubleClickText(page.getByText('Email notifications', { exact: true }).element());
  expect(changes).toEqual([true, false]);
  expect(control.checked).toBe(false);
  expectNoTextSelection(control);
});

it('S32 dragging across a switch label still selects its text', async () => {
  const control = await mount();
  const text = page.getByText('Email notifications', { exact: true }).element();
  await expectDragSelectsText(control, text, 'notification');
});
