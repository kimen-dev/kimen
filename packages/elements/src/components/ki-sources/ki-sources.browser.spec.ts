// @spec:110-ki-sources
import material3Css from '@kimen/tokens/css/material3?raw';
import { expect, it } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { definitions, sourcesFixture } from '../../../browser-tests/sources-fixture';
import { doubleClickText, expectNoTextSelection } from '../../../browser-tests/text-selection';

const fixture = sourcesFixture();
const { emulateReducedMotion } = commands as unknown as {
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

it('S18 renders the onmars summary as a small outlined control with one visible marker', async () => {
  fixture.innerHTML = `<ki-sources>${definitions}</ki-sources>`;
  const summary = page.getByText('2 sources', { exact: true });
  await expect.element(summary).toBeVisible();
  const control = summary.element();
  const style = getComputedStyle(control);
  expect(style.blockSize).toBe('32px');
  expect(style.borderStartStartRadius).toBe('8px');
  expect(style.borderInlineStartWidth).toBe('1px');
  expect(style.borderInlineStartColor).not.toBe('rgba(0, 0, 0, 0)');
  expect(style.paddingInlineStart).toBe('8px');
  expect(style.fontSize).toBe('13px');
  expect(style.fontWeight).toBe('600');
  expect(style.listStyleType).toBe('none');
  const chevron = control.querySelector('ki-icon[name="chevron-down"]');
  if (!chevron) throw new Error('Missing summary chevron');
  expect(chevron.checkVisibility()).toBe(true);
  await expect.poll(() => chevron.shadowRoot?.querySelector('svg')).toBeInstanceOf(SVGElement);
  expect(getComputedStyle(chevron).rotate).toBe('none');
});

it('S19 shows a hover layer and dips while the onmars summary is pressed', async () => {
  await emulateReducedMotion('no-preference');
  try {
    await parkPointer();
    fixture.innerHTML = `<ki-sources>${definitions}</ki-sources>`;
    const summary = page.getByText('2 sources', { exact: true });
    await expect.element(summary).toBeVisible();
    const control = summary.element();
    const resting = getComputedStyle(control).backgroundColor;
    await summary.hover();
    expect(getComputedStyle(control).backgroundColor).not.toBe(resting);
    try {
      await userEvent.pointer({ target: control, keys: '[MouseLeft>]' });
      expect(getComputedStyle(control).scale).toBe('0.98');
    } finally {
      await userEvent.pointer({ target: control, keys: '[/MouseLeft]' });
    }
    expect(getComputedStyle(control).scale).toBe('none');
  } finally {
    await emulateReducedMotion(null);
  }
});

it('S20 toggles the native named summary from the keyboard and turns the chevron without motion', async () => {
  await emulateReducedMotion('reduce');
  try {
    fixture.innerHTML = `<button>Before sources</button><ki-sources>${definitions}</ki-sources>`;
    const summary = page.getByText('2 sources', { exact: true });
    await expect.element(summary).toBeVisible();
    const control = summary.element();
    expect(control.localName).toBe('summary');
    expect(control.hasAttribute('aria-expanded')).toBe(false);
    await expect.element(summary).toHaveAccessibleName('2 sources');
    const chevron = control.querySelector('ki-icon');
    if (!chevron) throw new Error('Missing summary chevron');
    expect(chevron.getAttribute('aria-hidden')).toBe('true');
    expect(getComputedStyle(chevron).transitionDuration).toBe('0s');
    fixture.querySelector('button')?.focus();
    await userEvent.tab();
    await expect.element(summary).toHaveFocus();
    await userEvent.keyboard('{Enter}');
    await expect.element(page.getByRole('link', { name: 'Methods', exact: true })).toBeVisible();
    await expect.poll(() => getComputedStyle(chevron).rotate).toBe('180deg');
    expect(chevron.getAnimations()).toHaveLength(0);
    await expect.element(summary).toHaveAccessibleName('2 sources');
    await expect.element(summary).toHaveFocus();
  } finally {
    await emulateReducedMotion(null);
  }
});

it('S21 preserves the Material 3 native marker, appearance and pointer states', async () => {
  await emulateReducedMotion('reduce');
  const styles = document.createElement('style');
  styles.textContent = material3Css;
  document.head.append(styles);
  try {
    fixture.setAttribute('data-ki-theme', 'material3');
    fixture.innerHTML = `
      <ki-sources>${definitions}</ki-sources>
      <details><summary>Native marker</summary></details>`;
    await parkPointer();
    const summary = page.getByText('2 sources', { exact: true });
    await expect.element(summary).toBeVisible();
    const control = summary.element();
    const native = page.getByText('Native marker', { exact: true }).element();
    const style = getComputedStyle(control);
    expect(style.display).toBe(getComputedStyle(native).display);
    expect(style.listStyle).toBe(getComputedStyle(native).listStyle);
    expect(style.blockSize).toBe('24px');
    expect(style.borderStartStartRadius).toBe('0px');
    expect(style.borderInlineStartWidth).toBe('0px');
    expect(style.paddingInlineStart).toBe('0px');
    expect(style.fontSize).toBe('14px');
    expect(style.fontWeight).toBe(getComputedStyle(native).fontWeight);
    const chevron = control.querySelector('ki-icon');
    if (!chevron) throw new Error('Missing summary chevron');
    expect(chevron.checkVisibility()).toBe(false);
    const resting = style.backgroundColor;
    await summary.hover();
    expect(style.backgroundColor).toBe(resting);
    await summary.click();
    await expect.element(page.getByRole('link', { name: 'Methods', exact: true })).toBeVisible();
    expect(chevron.checkVisibility()).toBe(false);
  } finally {
    styles.remove();
    await emulateReducedMotion(null);
  }
});
