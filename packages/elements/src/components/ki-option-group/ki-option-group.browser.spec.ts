// @spec:323-ki-option-group
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, describe, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';

import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement as defineKiDivider } from '../../../dist/components/ki-divider.js';
import { defineCustomElement as defineKiOption } from '../../../dist/components/ki-option.js';
import { defineCustomElement as defineKiOptionGroup } from '../../../dist/components/ki-option-group.js';
import { defineCustomElement as defineKiSelect } from '../../../dist/components/ki-select.js';

type KiSelectElement = HTMLElement & { value: string };

const chapters = `
  <ki-option-group label="Part one">
    <ki-option value="intro">Introduction</ki-option>
    <ki-option value="scope">Scope</ki-option>
  </ki-option-group>
  <ki-option-group label="Part two">
    <ki-option value="method">Method</ki-option>
  </ki-option-group>
`;

const models = `
  <ki-option value="a">Model A<span slot="end">connected</span></ki-option>
  <ki-divider></ki-divider>
  <ki-option value="b">Model B</ki-option>
`;

beforeAll(() => {
  defineKiSelect();
  defineKiOption();
  defineKiOptionGroup();
  defineKiDivider();
});

afterEach(() => {
  document.body.replaceChildren();
});

const frames = async (count = 2) => {
  for (let index = 0; index < count; index += 1) {
    await new Promise((resolve) => requestAnimationFrame(resolve));
  }
};

async function mount(
  options: string,
  attrs = '',
  extra = '',
  wrapper: 'main' | 'form' = 'main',
): Promise<KiSelectElement> {
  document.body.replaceChildren();
  const style = document.createElement('style');
  style.textContent = tokensCss;
  const main = document.createElement('main');
  const host = wrapper === 'form' ? document.createElement('form') : main;
  host.innerHTML = `<ki-select label="Chapter" name="chapter" ${attrs}>${options}${extra}</ki-select>`;
  if (host !== main) main.append(host);
  document.body.append(style, main);
  await customElements.whenDefined('ki-select');
  await customElements.whenDefined('ki-option-group');
  await frames();
  return found(main.querySelector<KiSelectElement>('ki-select'));
}

const shadow = (select: KiSelectElement) => {
  if (!select.shadowRoot) throw new Error('missing shadow root');
  return select.shadowRoot;
};
function found<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) throw new Error('missing element');
  return value;
}
const trigger = (select: KiSelectElement) =>
  found(shadow(select).querySelector<HTMLButtonElement>('[part="trigger"]'));
const listbox = (select: KiSelectElement) =>
  found(shadow(select).querySelector<HTMLElement>('[part="listbox"]'));
const rows = (select: KiSelectElement) => [
  ...shadow(select).querySelectorAll<HTMLElement>('[role="option"]'),
];
const active = (select: KiSelectElement) =>
  shadow(select)
    .getElementById(trigger(select).getAttribute('aria-activedescendant') ?? '')
    // The label is the first child; the end content only describes the row.
    ?.firstElementChild?.textContent.trim();

async function open(select: KiSelectElement): Promise<void> {
  trigger(select).click();
  await frames();
  expect(listbox(select).matches(':popover-open')).toBe(true);
}

describe('ki-option-group', () => {
  it('S1: shows each group heading above its own options', async () => {
    const select = await mount(chapters);
    await open(select);
    const painted = [
      ...listbox(select).querySelectorAll<HTMLElement>('[part="group-label"], [role="option"]'),
    ].map((node) => node.textContent.trim());
    expect(painted).toEqual(['Part one', 'Introduction', 'Scope', 'Part two', 'Method']);
    const groups = [...listbox(select).querySelectorAll<HTMLElement>('[part="group"]')];
    expect(groups.map((group) => group.firstElementChild?.textContent.trim())).toEqual([
      'Part one',
      'Part two',
    ]);
    expect(groups.map((group) => group.querySelectorAll('[role="option"]').length)).toEqual([2, 1]);
  });

  it('S2: announces each group with its name and its own options', async () => {
    const select = await mount(chapters);
    await open(select);
    const groups = [...listbox(select).querySelectorAll<HTMLElement>('[role="group"]')];
    expect(
      groups.map((group) =>
        shadow(select)
          .getElementById(group.getAttribute('aria-labelledby') ?? '')
          ?.textContent.trim(),
      ),
    ).toEqual(['Part one', 'Part two']);
    await expect.element(page.getByRole('group', { name: 'Part one' })).toBeVisible();
    await expect.element(page.getByRole('group', { name: 'Part two' })).toBeVisible();
    await expect.element(page.getByRole('option', { name: 'Method', exact: true })).toBeVisible();
    await expectAccessible(document.body);
  });

  it('S3: does not choose a group heading', async () => {
    const select = await mount(chapters);
    let changes = 0;
    select.addEventListener('change', () => {
      changes += 1;
    });
    await open(select);
    shadow(select).querySelector<HTMLElement>('[part="group-label"]')?.click();
    await frames();
    expect(select.value).toBe('');
    expect(changes).toBe(0);
    expect(listbox(select).matches(':popover-open')).toBe(true);
    expect(rows(select).some((row) => row.getAttribute('aria-selected') === 'true')).toBe(false);
  });

  it('S4: skips the headings with the arrow keys', async () => {
    const select = await mount(chapters, 'value="scope"');
    trigger(select).focus();
    await open(select);
    expect(active(select)).toBe('Scope');
    await userEvent.keyboard('{ArrowDown}');
    expect(active(select)).toBe('Method');
    await userEvent.keyboard('{ArrowUp}');
    expect(active(select)).toBe('Scope');
    await userEvent.keyboard('{Home}');
    expect(active(select)).toBe('Introduction');
  });

  it('S5: finds an option in any group by typing', async () => {
    const select = await mount(chapters);
    trigger(select).focus();
    await userEvent.keyboard('Me');
    await frames();
    expect(listbox(select).matches(':popover-open')).toBe(true);
    expect(active(select)).toBe('Method');
  });

  it('S6: submits the value of an option chosen in a group', async () => {
    const select = await mount(chapters, '', '', 'form');
    const changes: string[] = [];
    select.addEventListener('change', () => {
      changes.push(select.value);
    });
    await open(select);
    rows(select)
      .find((row) => row.textContent.trim() === 'Method')
      ?.click();
    await frames();
    const form = found(document.querySelector('form'));
    expect(new FormData(form).get('chapter')).toBe('method');
    expect(changes).toEqual(['method']);
    expect(shadow(select).querySelector('[part="value"]')?.textContent.trim()).toBe('Method');
  });
});

describe('ki-option end content', () => {
  it('S7: shows the end content after the label', async () => {
    const select = await mount(models);
    await open(select);
    const [row] = rows(select);
    const [label, end] = [...(row?.children ?? [])];
    expect(label?.textContent.trim()).toBe('Model A');
    expect(end?.getAttribute('part')).toBe('option-end');
    expect(end?.textContent.trim()).toBe('connected');
    expect(
      (end?.getBoundingClientRect().left ?? 0) >= (label?.getBoundingClientRect().right ?? 1),
    ).toBe(true);
  });

  it('S8: keeps the label as the name and reads the end content as the description', async () => {
    const select = await mount(
      `${models}<ki-option>Model C<span slot="end">draft</span></ki-option>`,
    );
    await open(select);
    const named = page.getByRole('option', { name: 'Model A', exact: true });
    await expect.element(named).toBeVisible();
    await expect.element(named).toHaveAccessibleDescription('connected');
    const [row] = rows(select);
    const end = row?.querySelector('[part="option-end"]');
    expect(end?.getAttribute('aria-hidden')).toBe('true');
    expect(row?.getAttribute('aria-describedby')).toBe(end?.id);
    // Without a value the option submits its label, never its end content.
    rows(select)[2]?.click();
    await frames();
    expect(select.value).toBe('Model C');
    expect(shadow(select).querySelector('[part="value"]')?.textContent.trim()).toBe('Model C');
  });
});

describe('ki-select separators and footer', () => {
  it('S9: draws a rule between the options without adding an option', async () => {
    const select = await mount(models);
    await open(select);
    const rule = listbox(select).querySelector<HTMLElement>('[part="separator"]');
    expect(rule?.getAttribute('aria-hidden')).toBe('true');
    expect(rule?.previousElementSibling?.getAttribute('role')).toBe('option');
    expect(rule?.nextElementSibling?.getAttribute('role')).toBe('option');
    expect(rows(select)).toHaveLength(2);
    expect(rule?.getBoundingClientRect().height).toBeGreaterThan(0);
  });

  it('S10: shows the footer note below the last option', async () => {
    const select = await mount(
      models,
      '',
      '<span slot="footer">Draft models are not billed</span>',
    );
    await open(select);
    const footer = shadow(select).querySelector<HTMLElement>('[part="footer"]');
    const last = rows(select).at(-1);
    expect(footer?.hidden).toBe(false);
    // Firefox lays out in 1/60 px units, so adjacent edges can round apart by
    // one unit (153.883 against 153.900). Less than half a pixel is no overlap.
    expect(footer?.getBoundingClientRect().top).toBeGreaterThanOrEqual(
      (last?.getBoundingClientRect().bottom ?? Number.POSITIVE_INFINITY) - 0.5,
    );
    await expect.element(page.getByText('Draft models are not billed')).toBeVisible();
  });

  it('S11: reads the footer as the description and never as an option', async () => {
    const select = await mount(
      models,
      '',
      '<span slot="footer">Draft models are not billed</span>',
    );
    trigger(select).focus();
    await open(select);
    expect(active(select)).toBe('Model A');
    await userEvent.keyboard('{ArrowDown}{ArrowDown}{ArrowDown}');
    expect(active(select)).toBe('Model B');
    expect(rows(select)).toHaveLength(2);
    expect(shadow(select).querySelector('[part="footer"]')?.getAttribute('aria-hidden')).toBe(
      'true',
    );
    await expect
      .element(page.getByRole('combobox'))
      .toHaveAccessibleDescription('Draft models are not billed');
  });

  it('S11: leaves a select without a footer describing nothing extra', async () => {
    const select = await mount(models);
    expect(trigger(select).hasAttribute('aria-describedby')).toBe(false);
    expect(shadow(select).querySelector<HTMLElement>('[part="footer"]')?.hidden).toBe(true);
  });
});

describe('ki-option-group theming', () => {
  it('S12: restyles the heading when the label token is reassigned', async () => {
    const select = await mount(chapters);
    select.style.setProperty('--ki-option-group-label-fg', 'rgb(122, 31, 162)');
    await open(select);
    const heading = shadow(select).querySelector<HTMLElement>('[part="group-label"]');
    expect(heading ? getComputedStyle(heading).color : '').toBe('rgb(122, 31, 162)');
  });
});
