// @spec:220-ki-time-slot-picker
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-time-slot-picker.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
const start = '2026-12-01T09:00:00Z';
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

function mount() {
  const form = document.createElement('form');
  const picker = document.createElement('ki-time-slot-picker');
  picker.name = 'appointment';
  picker.label = 'Book an appointment';
  picker.locale = 'en-GB';
  picker.timeZone = 'Europe/Madrid';
  picker.timeZones = 'UTC,Europe/Madrid';
  picker.slots = [
    { start, available: true },
    { start: '2026-12-01T09:30:00Z', available: false },
    { start: '2026-12-01T10:00:00Z', available: true },
  ];
  form.append(picker);
  fixture.append(form);
  return { form, picker };
}

const slot = (name: string) => page.getByRole('button', { name, exact: true });

it('S1: selection updates the range and time-zone summary', async () => {
  const { picker } = mount();
  await slot('10:00').click();
  await expect.element(slot('10:00')).toHaveAttribute('aria-pressed', 'true');
  await expect
    .poll(() => picker.shadowRoot?.querySelector('[part="summary"]')?.textContent)
    .toMatch(/10:00.*10:30 Europe\/Madrid/);
});

it('S2: the arrows skip booked appointments and move the tab stop', async () => {
  mount();
  await expect.element(slot('10:00')).toBeVisible();
  (slot('10:00').element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(slot('11:00')).toHaveFocus();
  await expect.element(slot('11:00')).toHaveAttribute('tabindex', '0');
  await expect.element(slot('10:00')).toHaveAttribute('tabindex', '-1');
});

it('S3: the slot group is named by the full date and booked times are disabled', async () => {
  mount();
  await expect
    .element(page.getByRole('group', { name: 'Times on Tuesday, 1 December 2026' }))
    .toBeVisible();
  await expect.element(slot('10:30')).toBeDisabled();
  await expectAccessible(fixture);
});

it('S4: native form data contains the original ISO start', async () => {
  const { form } = mount();
  await slot('10:00').click();
  expect(new FormData(form).get('appointment')).toBe(start);
  form.reset();
  expect(new FormData(form).has('appointment')).toBe(false);
});

it('S5: the slots grid follows its gap token', async () => {
  const { picker } = mount();
  picker.style.setProperty('--ki-time-slot-picker-gap', '19px');
  await expect
    .poll(() => {
      const grid = picker.shadowRoot?.querySelector('[part="slots"]');
      return grid && getComputedStyle(grid).columnGap;
    })
    .toBe('19px');
});

it('S6: changing display zone moves a late appointment to the next day', async () => {
  const { picker } = mount();
  picker.timeZone = 'UTC';
  picker.slots = [{ start: '2026-12-01T23:30:00Z', available: true }];
  await expect.element(slot('23:30')).toBeVisible();
  await page.getByRole('combobox', { name: 'Time zone' }).click();
  await page.getByRole('option', { name: 'Europe/Madrid' }).click();
  await expect
    .element(page.getByRole('group', { name: 'Times on Wednesday, 2 December 2026' }))
    .toBeVisible();
  await expect.element(slot('00:30')).toBeVisible();
});

it('S7: Confirm emits the selected value once', async () => {
  const { picker } = mount();
  const values: string[] = [];
  picker.addEventListener('ki-confirm', (event: CustomEvent<{ value: string }>) =>
    values.push(event.detail.value),
  );
  await slot('10:00').click();
  await page.getByRole('button', { name: 'Confirm' }).click();
  expect(values).toEqual([start]);
});
