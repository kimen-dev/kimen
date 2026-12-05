// @spec:110-ki-sources
import material3Css from '@kimen/tokens/css/material3?raw';
import { expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import {
  definitions,
  shadowLinkHasFocus,
  sourcesFixture,
} from '../../../browser-tests/sources-fixture';
import { doubleClickText, expectNoTextSelection } from '../../../browser-tests/text-selection';
import { settleFrames } from '../../../browser-tests/visual/fixtures';
import { defineCustomElement as defineButton } from '../../../dist/components/ki-button.js';
import { defineCustomElement as defineIcon } from '../../../dist/components/ki-icon.js';
import { mediaPreferencePollOptions } from '../../../browser-tests/media-preference';

const fixture = sourcesFixture();
defineButton();
defineIcon();
const { accessibilityTree, emulateColorScheme, emulateReducedMotion } = commands as unknown as {
  accessibilityTree: () => Promise<
    { role: string; name: string; focusable: boolean; expanded: boolean | null }[] | null
  >;
  emulateColorScheme: (value: 'dark' | 'light' | null) => Promise<void>;
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};

function titles(): string[] {
  const list = fixture.querySelector('ki-sources')?.shadowRoot;
  return Array.from(list?.querySelectorAll('[part="title"]') ?? [], (title) => title.textContent);
}

function numbers(): string[] {
  return Array.from(
    fixture.querySelectorAll('ki-citation'),
    (citation) => citation.shadowRoot?.querySelector('a')?.textContent.trim() ?? '',
  );
}

it('S1 uses first citation order, reuses numbers and lists uncited sources last', async () => {
  fixture.innerHTML = `
    <p>Method<ki-citation ref="methods"></ki-citation>, result<ki-citation ref="findings"></ki-citation>,
      and method again<ki-citation ref="methods"></ki-citation>.</p>
    <ki-sources open>
      ${definitions}
      <ki-source id="appendix" href="https://example.org/appendix" title="Appendix"></ki-source>
    </ki-sources>`;
  await expect.poll(numbers).toEqual(['1', '2', '1']);
  await expect.poll(titles).toEqual(['Methods', 'Findings', 'Appendix']);
});

it('S2 opens native disclosure and shows source domains and snippets', async () => {
  fixture.innerHTML = `<ki-sources>${definitions}</ki-sources>`;
  const summary = page.getByText('2 sources', { exact: true });
  const method = page.getByRole('link', { name: 'Methods', exact: true });
  await expect.element(summary).toBeVisible();
  expect(method.query()).toBeNull();

  await summary.click();
  await expect.element(method).toBeVisible();
  await expect.element(page.getByText('example.org', { exact: true })).toBeVisible();
  await expect.element(page.getByText('How the study ran.', { exact: true })).toBeVisible();
  await expect.poll(() => fixture.querySelector('ki-sources')?.hasAttribute('open')).toBe(true);
});

it('S9 keeps authored destinations on source cards and their citations', async () => {
  fixture.innerHTML = `
    <p><ki-citation ref="evidence"></ki-citation><ki-citation ref="source-methods"></ki-citation></p>
    <ki-sources open>
      <ki-source id="evidence" href="#details" title="Evidence"></ki-source>
      <ki-source id="source-methods" href="/fallback"><a href="../methods">Methods</a></ki-source>
    </ki-sources>
    <h2 id="details">Details</h2>`;

  await expect
    .element(page.getByRole('link', { name: 'Evidence', exact: true }))
    .toHaveAttribute('href', '#details');
  await expect
    .element(page.getByRole('link', { name: 'Source 1: Evidence' }))
    .toHaveAttribute('href', '#details');
  await expect
    .element(page.getByRole('link', { name: 'Methods', exact: true }))
    .toHaveAttribute('href', '../methods');
  await expect
    .element(page.getByRole('link', { name: 'Source 2: Methods' }))
    .toHaveAttribute('href', '../methods');
});

it('S5 renumbers an earlier streamed citation and its list', async () => {
  fixture.innerHTML = `<p><ki-citation ref="findings"></ki-citation></p><ki-sources open>${definitions}</ki-sources>`;
  await expect.poll(numbers).toEqual(['1']);
  fixture
    .querySelector('p')
    ?.insertAdjacentHTML('afterbegin', '<ki-citation ref="methods"></ki-citation>');
  await expect.poll(numbers).toEqual(['1', '2']);
  await expect.poll(titles).toEqual(['Methods', 'Findings']);
});

it('S6 numbers references independently across lists', async () => {
  fixture.innerHTML = `
    <p><ki-citation ref="another"></ki-citation><ki-citation ref="methods"></ki-citation></p>
    <ki-sources open>${definitions}</ki-sources>
    <ki-sources open><ki-source id="another" title="Another answer" href="https://example.com"></ki-source></ki-sources>`;
  await expect.poll(numbers).toEqual(['1', '1']);
  await expect.poll(titles).toEqual(['Methods', 'Findings']);
});

it('S9 discloses an ordered list of named links and passes axe', async () => {
  await parkPointer();
  fixture.innerHTML = `
    <p>Study<ki-citation ref="methods"></ki-citation>.</p><ki-sources open>${definitions}</ki-sources>`;
  await expect.element(page.getByRole('link', { name: 'Source 1: Methods' })).toBeVisible();
  const items = page.getByRole('list').getByRole('listitem');
  expect(items.elements()).toHaveLength(2);
  const method = items.nth(0).getByRole('link', { name: 'Methods', exact: true });
  await expect.element(method).toBeVisible();
  await expect.element(method).toHaveAccessibleDescription('example.org How the study ran.');
  await expect
    .element(items.nth(1).getByRole('link', { name: 'Findings', exact: true }))
    .toBeVisible();
  expect(fixture.querySelector('ki-sources')?.shadowRoot?.querySelector('ol')).toBeInstanceOf(
    HTMLOListElement,
  );
  await expectAccessible(fixture);
});

it('S11 mirrors the position of the source number in RTL', async () => {
  fixture.dir = 'rtl';
  fixture.innerHTML = `<ki-sources open>${definitions}</ki-sources>`;
  await expect.element(page.getByRole('link', { name: 'Methods', exact: true })).toBeVisible();
  const card = page.getByRole('link', { name: 'Methods', exact: true }).element();
  const marker = card.querySelector('[part="number"]');
  const title = card.querySelector('[part="title"]');
  expect(marker).toBeInstanceOf(HTMLElement);
  expect(title).toBeInstanceOf(HTMLElement);
  expect(marker?.getBoundingClientRect().left).toBeGreaterThan(
    title?.getBoundingClientRect().left ?? 0,
  );
});

it('S17 double-clicking the sources summary leaves it closed without selecting text', async () => {
  fixture.innerHTML = `<ki-sources>${definitions}</ki-sources>`;
  const summary = page.getByText('2 sources', { exact: true });
  await expect.element(summary).toBeVisible();
  await doubleClickText(summary.element());
  const host = fixture.querySelector('ki-sources');
  if (!host) throw new Error('Missing sources');
  expect(host.shadowRoot?.querySelector('details')?.open).toBe(false);
  expectNoTextSelection(host);
});

it('S27 keeps the sources list closed after a second activation before render', async () => {
  fixture.innerHTML = `<ki-sources>${definitions}</ki-sources>`;
  await expect.element(page.getByText('2 sources', { exact: true })).toBeVisible();
  const host = fixture.querySelector('ki-sources');
  const disclosure = host?.shadowRoot?.querySelector('details');
  const summary = disclosure?.querySelector('summary');
  if (!host || !disclosure || !summary) throw new Error('Missing sources disclosure');
  await settleFrames(3);

  const beforeRender = new Promise<boolean>((resolve) => {
    // Capture the first native toggle so our frame runs before Stencil's update.
    disclosure.addEventListener(
      'toggle',
      () => {
        requestAnimationFrame(() => {
          const pending = host.open && !host.hasAttribute('open');
          summary.click();
          resolve(pending);
        });
      },
      { capture: true, once: true },
    );
  });
  summary.click();
  expect(await beforeRender).toBe(true);
  await settleFrames(3);
  expect(disclosure.open).toBe(false);
  expect(host.open).toBe(false);
});

// The reference control of S18 and S19: a real small secondary ki-button with
// the same label and an end chevron, so the summary is measured against the
// button itself rather than against numbers copied from it.
const reference = `<p><ki-button size="sm" variant="secondary">2 sources<ki-icon slot="end" name="chevron-down"></ki-icon></ki-button></p>`;

// Every painted trait of the two controls. The button's resting shadow is a
// transparent zero offset (no paint), and a control on the page carries none,
// so the shadow is not compared.
const paintedTraits = [
  'background-color',
  'background-image',
  'backdrop-filter',
  'border-top-color',
  'border-right-color',
  'border-bottom-color',
  'border-left-color',
  'border-top-style',
  'border-right-style',
  'border-bottom-style',
  'border-left-style',
  'border-top-width',
  'border-right-width',
  'border-bottom-width',
  'border-left-width',
  'border-top-left-radius',
  'border-top-right-radius',
  'border-bottom-right-radius',
  'border-bottom-left-radius',
  'color',
  'cursor',
  'font-family',
  'font-size',
  'font-weight',
  'line-height',
] as const;

interface Control {
  readonly box: HTMLElement;
  readonly label: Node;
  readonly chevron: Element;
}

function round(value: number): number {
  return Math.round(value * 100) / 100;
}

// Paint, size and the positions of the label and chevron inside the box. The
// label starts after the border and inset alone, so a native disclosure marker
// painted before it would move it in every engine.
function appearance({ box, label, chevron }: Control) {
  const style = getComputedStyle(box);
  const outer = box.getBoundingClientRect();
  const range = document.createRange();
  range.selectNodeContents(label);
  const text = range.getBoundingClientRect();
  const icon = chevron.getBoundingClientRect();
  const paint = Object.fromEntries(
    paintedTraits.map((name) => [name, style.getPropertyValue(name)]),
  ) as Record<(typeof paintedTraits)[number], string>;
  return {
    ...paint,
    blockSize: round(outer.height),
    inlineSize: round(outer.width),
    labelStart: round(text.left - outer.left),
    labelTop: round(text.top - outer.top),
    chevronEnd: round(outer.right - icon.right),
    chevronTop: round(icon.top - outer.top),
    chevronSize: [round(icon.width), round(icon.height)],
  };
}

async function summaryAndButton(): Promise<{ summary: Control; button: Control; host: Element }> {
  fixture.innerHTML = `<ki-sources>${definitions}</ki-sources>${reference}`;
  const sources = fixture.querySelector('ki-sources');
  const host = fixture.querySelector('ki-button');
  await expect
    .poll(() => sources?.shadowRoot?.querySelector('summary')?.checkVisibility())
    .toBe(true);
  await expect
    .poll(() => host?.shadowRoot?.querySelector('button'))
    .toBeInstanceOf(HTMLButtonElement);
  const box = sources?.shadowRoot?.querySelector('summary');
  const chevron = box?.querySelector('ki-icon');
  const button = host?.shadowRoot?.querySelector('button');
  const buttonChevron = host?.querySelector('ki-icon');
  if (!box?.firstChild || !chevron || !host?.firstChild || !button || !buttonChevron) {
    throw new Error('Missing summary or reference button');
  }
  for (const icon of [chevron, buttonChevron]) {
    await expect.poll(() => icon.shadowRoot?.querySelector('svg')).toBeInstanceOf(SVGElement);
  }
  return {
    summary: { box, label: box.firstChild, chevron },
    button: { box: button, label: host.firstChild, chevron: buttonChevron },
    host,
  };
}

// WebKit re-evaluates the media queries of a shadow tree only while it is in
// the document, so every preference is emulated after the components mount.
async function preferReducedMotion(reduce: boolean): Promise<void> {
  await emulateReducedMotion(reduce ? 'reduce' : 'no-preference');
  await expect.poll(() => matchMedia('(prefers-reduced-motion: reduce)').matches).toBe(reduce);
}

async function pressed<T>(target: Element, read: () => T): Promise<T> {
  await userEvent.pointer({ target, keys: '[MouseLeft>]' });
  try {
    return read();
  } finally {
    await userEvent.pointer({ target, keys: '[/MouseLeft]' });
  }
}

it('S18 renders the onmars summary as a small outlined control with one visible marker', async () => {
  const { summary, button } = await summaryAndButton();
  try {
    await preferReducedMotion(true);
    const style = getComputedStyle(summary.box);
    expect(style.blockSize).toBe('32px');
    expect(style.borderStartStartRadius).toBe('8px');
    expect(style.borderInlineStartWidth).toBe('1px');
    expect(style.borderInlineStartColor).not.toBe('rgba(0, 0, 0, 0)');
    expect(style.fontSize).toBe('13px');
    expect(style.fontWeight).toBe('600');
    expect(style.listStyleType).toBe('none');
    const resting = appearance(summary);
    expect(resting.labelStart).toBe(12);
    expect(resting.chevronEnd).toBe(8);
    expect(resting).toEqual(appearance(button));
    expect((summary.chevron as HTMLElement & { name?: string }).name).toBe('chevron-down');
    expect(summary.chevron.checkVisibility()).toBe(true);
    expect(getComputedStyle(summary.chevron).rotate).toBe('none');

    await emulateColorScheme('dark');
    await expect.poll(() => matchMedia('(prefers-color-scheme: dark)').matches).toBe(true);
    await expect
      .poll(() => appearance(summary).color, mediaPreferencePollOptions)
      .not.toBe(resting.color);
    expect(appearance(summary)).toEqual(appearance(button));
  } finally {
    await emulateColorScheme(null);
    await emulateReducedMotion(null);
  }
});

it('S19 shows a hover layer and dips while the onmars summary is pressed', async () => {
  await parkPointer();
  const { summary, button, host } = await summaryAndButton();
  try {
    await preferReducedMotion(true);
    const resting = appearance(summary);
    await userEvent.hover(summary.box);
    const hovered = appearance(summary);
    expect(hovered['background-color']).not.toBe(resting['background-color']);
    expect(hovered['background-image']).not.toBe('none');
    await userEvent.hover(host);
    expect(hovered).toEqual(appearance(button));

    // A press keeps the hover layer, and the reduced-motion request removes
    // the dip.
    expect(await pressed(summary.box, () => appearance(summary))).toEqual(hovered);
    expect(await pressed(summary.box, () => getComputedStyle(summary.box).scale)).toBe('none');

    await preferReducedMotion(false);
    expect(await pressed(summary.box, () => getComputedStyle(summary.box).scale)).toBe('0.98');
    expect(getComputedStyle(summary.box).scale).toBe('none');
  } finally {
    await emulateReducedMotion(null);
  }
});

it('S20 toggles the native named summary from the keyboard and turns the chevron without motion', async () => {
  fixture.innerHTML = `<input aria-label="Before sources"><ki-sources>${definitions}</ki-sources><input aria-label="After sources">`;
  const summary = page.getByText('2 sources', { exact: true });
  await expect.element(summary).toBeVisible();
  try {
    await preferReducedMotion(true);
    const control = summary.element();
    const host = fixture.querySelector('ki-sources');
    if (!host?.shadowRoot) throw new Error('Missing sources');
    expect(control.localName).toBe('summary');
    expect(control.hasAttribute('aria-expanded')).toBe(false);
    await expect.element(summary).toHaveAccessibleName('2 sources');
    const chevron = control.querySelector('ki-icon');
    if (!chevron) throw new Error('Missing summary chevron');
    expect(chevron.getAttribute('aria-hidden')).toBe('true');
    expect(getComputedStyle(chevron).transitionDuration).toBe('0s');
    // The engine's own tree, where it can be read (CDP, Chromium only; null
    // elsewhere): the summary is still the native disclosure control, and the
    // engine reports its state.
    const disclosures = async () =>
      (await accessibilityTree())?.filter((node) => node.name === '2 sources' && node.focusable);
    const engine = await disclosures();
    if (engine !== undefined) {
      expect(engine).toEqual([
        expect.objectContaining({ role: 'DisclosureTriangle', expanded: false }),
      ]);
    }

    fixture.querySelector('input')?.focus();
    await userEvent.tab();
    await expect.poll(() => shadowLinkHasFocus(control)).toBe(true);
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('link', { name: 'Methods', exact: true })).toBeVisible();
    await expect.poll(() => getComputedStyle(chevron).rotate).toBe('180deg');
    expect(host.shadowRoot.getAnimations()).toHaveLength(0);
    await expect.element(summary).toHaveAccessibleName('2 sources');
    expect(shadowLinkHasFocus(control)).toBe(true);
    if (engine !== undefined) {
      expect(await disclosures()).toEqual([
        expect.objectContaining({ role: 'DisclosureTriangle', expanded: true }),
      ]);
    }

    await userEvent.keyboard('[Space]');
    await expect.poll(() => host.hasAttribute('open')).toBe(false);
    expect(getComputedStyle(chevron).rotate).toBe('none');
    await userEvent.keyboard('[Space]');
    await expect.poll(() => host.hasAttribute('open')).toBe(true);
    expect(getComputedStyle(chevron).rotate).toBe('180deg');
    expect(host.shadowRoot.getAnimations()).toHaveLength(0);
  } finally {
    await emulateReducedMotion(null);
  }
});

it('S21 preserves the Material 3 native marker, appearance and pointer states', async () => {
  const styles = document.createElement('style');
  styles.textContent = material3Css;
  document.head.append(styles);
  let emulated = false;
  try {
    fixture.setAttribute('data-ki-theme', 'material3');
    fixture.innerHTML = `
      <ki-sources>${definitions}</ki-sources>
      <details><summary>Native marker</summary></details>`;
    await parkPointer();
    const summary = page.getByText('2 sources', { exact: true });
    await expect.element(summary).toBeVisible();
    // Motion allowed, so a press that dipped would show.
    emulated = true;
    await preferReducedMotion(false);
    const control = summary.element();
    const native = page.getByText('Native marker', { exact: true }).element();
    const style = getComputedStyle(control);
    // The native summary takes the same type, so its marker sits at the same
    // place: the count starts exactly where the native label does.
    for (const property of ['font-family', 'font-size', 'font-weight', 'line-height']) {
      native.style.setProperty(property, style.getPropertyValue(property));
    }
    const labelStart = (element: Element) => {
      const range = document.createRange();
      range.selectNodeContents(element.firstChild ?? element);
      return round(range.getBoundingClientRect().left - element.getBoundingClientRect().left);
    };
    expect(labelStart(control)).toBeGreaterThan(0);
    expect(labelStart(control)).toBe(labelStart(native));
    expect(style.display).toBe(getComputedStyle(native).display);
    expect(style.listStyle).toBe(getComputedStyle(native).listStyle);
    expect(style.blockSize).toBe('24px');
    expect(style.borderStartStartRadius).toBe('0px');
    expect(style.borderInlineStartWidth).toBe('0px');
    expect(style.paddingInlineStart).toBe('0px');
    expect(style.fontSize).toBe('14px');
    native.style.removeProperty('font-weight');
    expect(style.fontWeight).toBe(getComputedStyle(native).fontWeight);
    const chevron = control.querySelector('ki-icon');
    if (!chevron) throw new Error('Missing summary chevron');
    expect(chevron.checkVisibility()).toBe(false);
    const resting = [style.backgroundColor, style.backgroundImage];
    await summary.hover();
    expect([style.backgroundColor, style.backgroundImage]).toEqual(resting);
    expect(
      await pressed(control, () => [style.backgroundColor, style.backgroundImage, style.scale]),
    ).toEqual([...resting, 'none']);
    await expect.element(page.getByRole('link', { name: 'Methods', exact: true })).toBeVisible();
    expect(chevron.checkVisibility()).toBe(false);
  } finally {
    if (emulated) await emulateReducedMotion(null);
    styles.remove();
  }
});
