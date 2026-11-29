// @spec:005-ki-select
import tokensCss from '@kimen/tokens/css?raw';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { commands } from 'vitest/browser';
import { defineAllComponents } from './all-components';

const help = 'Use the details from your account to complete this field. '.repeat(8).trim();
const error = 'Required.';
const option = '<ki-option value="a">Alpha</ki-option>';
const browserCommands = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | null) => Promise<void>;
};

beforeAll(() => {
  defineAllComponents();
});

afterEach(() => {
  document.body.replaceChildren();
});

async function mount(tag: string, attributes = '', children = '', width = 'max-content') {
  const styles = document.createElement('style');
  styles.textContent = tokensCss;
  const form = document.createElement('form');
  form.style.cssText = `display:inline-flex;align-items:center;inline-size:${width}`;
  form.innerHTML = `<${tag} ${attributes}>${children}</${tag}>`;
  document.body.append(styles, form);
  const host = form.querySelector<HTMLElement>(tag);
  if (!host) throw new Error(`Missing ${tag} fixture`);
  const controlPart = tag === 'ki-select' ? 'trigger' : 'field';
  await expect.poll(() => part(host, controlPart)).toBeInstanceOf(HTMLElement);
  return { form, host, control: () => part(host, controlPart) };
}

function part(host: HTMLElement, name: string): HTMLElement | null | undefined {
  return host.shadowRoot?.querySelector<HTMLElement>(`[part="${name}"]`);
}

function inlineSize(element: Element | null | undefined): number {
  if (!element) throw new Error('Missing field part');
  return element.getBoundingClientRect().width;
}

function cellSizes(host: HTMLElement): number[] {
  return Array.from(host.shadowRoot?.querySelectorAll('[part="cell"]') ?? [], inlineSize);
}

it.each([
  ['ki-input', '', ''],
  ['ki-input', 'show-count maxlength="250"', ''],
  ['ki-textarea', '', ''],
  ['ki-textarea', 'show-count maxlength="250"', ''],
  ['ki-select', '', option],
  ['ki-number-input', '', ''],
  ['ki-combobox', '', option],
  ['ki-date-picker', '', ''],
  ['ki-time-input', '', ''],
  ['ki-code-input', '', ''],
])(
  'keeps the %s control width stable in a content-sized row (%s)',
  async (tag, attrs, children) => {
    const { form, host, control } = await mount(
      tag,
      `required ${attrs} help-text="${help}" error-text="${error}"`,
      children,
    );
    await expect.poll(() => part(host, 'help')?.textContent.trim()).toBe(help);
    const widthWithHelp = inlineSize(control());

    expect(form.checkValidity()).toBe(false);

    await expect.poll(() => part(host, 'error')?.textContent.trim()).toBe(error);
    expect(part(host, 'help')).toBeNull();
    expect(inlineSize(control())).toBeCloseTo(widthWithHelp, 1);
  },
);

it.each(['ki-input', 'ki-textarea'])(
  'fits the %s character count beside wrapped help',
  async (tag) => {
    const { host, control } = await mount(tag, `show-count maxlength="250" help-text="${help}"`);
    const count = part(host, 'count');
    const message = part(host, 'help');
    if (!count || !message) throw new Error('Missing count or help');

    const field = control();
    if (!field) throw new Error('Missing field');
    expect(count.getBoundingClientRect().right).toBeLessThanOrEqual(
      field.getBoundingClientRect().right,
    );
    expect(count.clientWidth).toBeGreaterThan(0);
    expect(count.scrollWidth).toBe(count.clientWidth);
    expect(message.scrollWidth).toBe(message.clientWidth);
  },
);

it('keeps the six code cells at their token size through validation in a centred column', async () => {
  try {
    await browserCommands.emulateReducedMotion('reduce');
    const { form, host } = await mount(
      'ki-code-input',
      `required help-text="${help}" error-text="${error}" style="--ki-code-input-cell-size: 54px"`,
    );
    form.style.flexDirection = 'column';
    await expect.poll(() => part(host, 'help')?.textContent.trim()).toBe(help);
    const expected = Array<number>(6).fill(54);
    expect(cellSizes(host)).toEqual(expected);

    expect(form.checkValidity()).toBe(false);

    await expect.poll(() => part(host, 'error')?.textContent.trim()).toBe(error);
    expect(cellSizes(host)).toEqual(expected);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});

it('shrinks the six code cells to fit a 220 px row', async () => {
  const { form, host, control } = await mount('ki-code-input', '', '', '220px');

  expect(inlineSize(control())).toBeCloseTo(inlineSize(form), 1);
  const cells = cellSizes(host);
  expect(cells).toHaveLength(6);
  expect(Math.min(...cells)).toBeGreaterThan(0);
  expect(Math.max(...cells)).toBeLessThan(48);
});

it('S31 applies the themed minimum width to an empty select in a content-sized row', async () => {
  try {
    await browserCommands.emulateReducedMotion('reduce');
    const { host, control } = await mount('ki-select', '', option);
    expect(inlineSize(control())).toBeGreaterThanOrEqual(160);

    host.style.setProperty('--ki-select-min-inline-size', '240px');

    await expect.poll(() => inlineSize(control())).toBeCloseTo(240, 1);
  } finally {
    await browserCommands.emulateReducedMotion(null);
  }
});
