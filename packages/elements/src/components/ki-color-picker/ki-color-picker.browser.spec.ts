// @spec:219-ki-color-picker
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-color-picker.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
beforeAll(() => {
  defineCustomElement();
  style.textContent = tokensCss;
  document.head.append(style);
  document.body.append(fixture);
});
afterEach(() => {
  fixture.replaceChildren();
});
afterAll(() => {
  fixture.remove();
  style.remove();
});

function mount(inline = true) {
  const form = document.createElement('form');
  const picker = document.createElement('ki-color-picker');
  picker.label = 'Accent';
  picker.name = 'accent';
  picker.value = '#bc4c26';
  picker.swatches = '#bc4c26,#1a9a8a,#4a63c7';
  picker.inline = inline;
  form.append(picker);
  fixture.append(form);
  return { picker, form };
}

it('S1: opening the trigger and choosing a swatch updates the colour once', async () => {
  const { picker } = mount(false);
  const changes: string[] = [];
  picker.addEventListener('ki-change', (event: CustomEvent<{ value: string }>) =>
    changes.push(event.detail.value),
  );
  await page.getByRole('button', { name: 'Accent #bc4c26' }).click();
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  expect(picker.value).toBe('#1a9a8a');
  expect(changes).toEqual(['#1a9a8a']);
});

it('S2: arrows control the independent brightness and saturation dimensions', async () => {
  mount();
  const area = page.getByRole('slider', { name: 'Saturation and brightness' });
  await expect.element(area).toHaveAttribute('aria-valuetext', 'Saturation 80%, brightness 74%');
  (area.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowUp}');
  await expect.element(area).toHaveAttribute('aria-valuetext', 'Saturation 80%, brightness 76%');
  await userEvent.keyboard('{ArrowLeft}');
  await expect.element(area).toHaveAttribute('aria-valuetext', 'Saturation 78%, brightness 76%');
});

it('S3: the colour editor has two named sliders and pressed swatches', async () => {
  mount();
  await expect.element(page.getByRole('slider', { name: 'Hue' })).toBeVisible();
  await expect
    .element(page.getByRole('slider', { name: 'Saturation and brightness' }))
    .toBeVisible();
  await expect
    .element(page.getByRole('button', { name: '#bc4c26' }))
    .toHaveAttribute('aria-pressed', 'true');
  await expectAccessible(fixture);
});

it('S4: a selected colour is included in native form data', async () => {
  const { form } = mount();
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  expect(new FormData(form).get('accent')).toBe('#1a9a8a');
});

it('S5: the trigger border follows its component token', async () => {
  const { picker } = mount(false);
  picker.style.setProperty('--ki-color-picker-trigger-border', 'rgb(27, 44, 71)');
  await expect
    .poll(() => {
      const trigger = picker.shadowRoot?.querySelector('[part="trigger"]');
      return trigger && getComputedStyle(trigger).borderBlockStartColor;
    })
    .toBe('rgb(27, 44, 71)');
});

it('S6: committing typed OKLCH publishes hex', async () => {
  const { picker } = mount();
  await page.getByRole('textbox', { name: 'Hex or OKLCH' }).fill('oklch(100% 0 0)');
  await userEvent.keyboard('{Enter}');
  expect(picker.value).toBe('#ffffff');
});

it('S7: native reset restores the initial swatch and form data', async () => {
  const { picker, form } = mount();
  await page.getByRole('button', { name: '#1a9a8a' }).click();
  form.reset();
  await expect
    .element(page.getByRole('button', { name: '#bc4c26' }))
    .toHaveAttribute('aria-pressed', 'true');
  expect(picker.value).toBe('#bc4c26');
  expect(new FormData(form).get('accent')).toBe('#bc4c26');
});

it('blocks native validity for malformed text and omits disabled values', async () => {
  const { picker, form } = mount();
  const entry = page.getByRole('textbox', { name: 'Hex or OKLCH' });
  await entry.fill('not a colour');
  await userEvent.keyboard('{Enter}');
  expect(form.checkValidity()).toBe(false);
  picker.disabled = true;
  expect(form.checkValidity()).toBe(true);
  expect(new FormData(form).has('accent')).toBe(false);
});
