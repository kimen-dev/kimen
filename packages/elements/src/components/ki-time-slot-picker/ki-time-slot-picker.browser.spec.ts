import { markBrowserNotApplicable } from '../../../browser-tests/suite-applicability';
// @spec:220-ki-time-slot-picker
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { commands, page, userEvent } from 'vitest/browser';
import { expectAccessible, parkPointer } from '../../../browser-tests/axe';
import { expectFocused } from '../../../browser-tests/release-focus';
import { defineCustomElement } from '../../../dist/components/ki-time-slot-picker.js';

const style = document.createElement('style');
const fixture = document.createElement('main');
const start = '2026-12-01T09:00:00Z';
const browserCommands = commands as unknown as {
  emulateReducedMotion: (value: 'reduce' | 'no-preference' | null) => Promise<void>;
};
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

function mount(value = '') {
  const form = document.createElement('form');
  const picker = document.createElement('ki-time-slot-picker');
  picker.name = 'appointment';
  picker.value = value;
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
  await expectFocused(slot('11:00'));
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

it('S4: native submission focuses the first available slot and submits the original ISO start', async () => {
  const { form, picker } = mount();
  picker.required = true;
  picker.slots = [{ start: '2026-12-01T08:30:00Z', available: false }, ...(picker.slots ?? [])];
  const later = document.createElement('input');
  later.required = true;
  form.append(later);
  const submitted: FormData[] = [];
  form.addEventListener('submit', (event) => {
    event.preventDefault();
    submitted.push(new FormData(form));
  });
  await expect.element(slot('09:30')).toBeDisabled();
  form.requestSubmit();
  await expectFocused(slot('10:00'));
  expect(submitted).toHaveLength(0);
  await slot('10:00').click();
  later.value = 'valid';
  form.requestSubmit();
  expect(submitted.map((data) => data.get('appointment'))).toEqual([start]);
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

it('disambiguates repeated fall-back times and both endpoints of a range', async () => {
  const { picker, form } = mount();
  const summer = '2026-10-25T02:30:00+02:00';
  const winter = '2026-10-25T02:30:00+01:00';
  picker.slots = [
    { start: summer, end: winter, available: true },
    { start: winter, available: true },
  ];
  await expect.element(slot('02:30 GMT+1')).toBeVisible();
  await slot('02:30 GMT+2').click();
  await expect
    .poll(() => picker.shadowRoot?.querySelector('[part="summary"]')?.textContent)
    .toMatch(/02:30 GMT\+2.*02:30 GMT\+1/);
  expect(new FormData(form).get('appointment')).toBe(summer);
  await slot('02:30 GMT+1').click();
  expect(new FormData(form).get('appointment')).toBe(winter);
});

it('removes time zone choices and the submitted selection with their attributes', async () => {
  const { picker, form } = mount();
  picker.setAttribute('time-zones', 'UTC,Europe/Madrid');
  picker.setAttribute('value', start);
  picker.required = true;
  const zones = page.getByRole('combobox', { name: 'Time zone' });
  await expect.element(zones).toBeVisible();
  expect(new FormData(form).get('appointment')).toBe(start);
  picker.removeAttribute('time-zones');
  picker.removeAttribute('value');
  await expect.element(zones).not.toBeInTheDocument();
  expect(new FormData(form).has('appointment')).toBe(false);
  expect(form.checkValidity()).toBe(false);
});

it('resets to the initial selection, restores silently, and returns data after fieldset re-enable', async () => {
  const { form, picker } = mount(start);
  const fieldset = document.createElement('fieldset');
  form.append(fieldset);
  fieldset.append(picker);
  await slot('11:00').click();
  form.reset();
  await expect.element(slot('10:00')).toHaveAttribute('aria-pressed', 'true');
  expect(new FormData(form).get('appointment')).toBe(start);
  fieldset.disabled = true;
  await expect.element(slot('10:00')).toBeDisabled();
  expect(new FormData(form).has('appointment')).toBe(false);
  fieldset.disabled = false;
  await expect.element(slot('10:00')).toBeEnabled();
  expect(new FormData(form).get('appointment')).toBe(start);
  const changes = vi.fn();
  picker.addEventListener('ki-change', changes);
  (
    picker as HTMLKiTimeSlotPickerElement & {
      formStateRestoreCallback(state: string): void;
    }
  ).formStateRestoreCallback('');
  await expect.element(slot('10:00')).toHaveAttribute('aria-pressed', 'false');
  expect(new FormData(form).has('appointment')).toBe(false);
  expect(changes).not.toHaveBeenCalled();
});

it('uses the disabled button surface for booked times', async () => {
  mount();
  const booked = slot('10:30');
  await expect.element(booked).toBeDisabled();
  const reference = document.createElement('span');
  reference.style.backgroundColor = 'var(--ki-button-secondary-neutral-disabled-bg)';
  fixture.append(reference);
  expect(getComputedStyle(booked.element()).backgroundColor).toBe(
    getComputedStyle(reference).backgroundColor,
  );
});

it('keeps the selected slot surface under its hover overlay', async (test) => {
  if (!matchMedia('(hover: hover)').matches) {
    markBrowserNotApplicable(test, 'requires-hover');
  }
  mount(start);
  const selected = slot('10:00');
  await expect.element(selected).toHaveAttribute('aria-pressed', 'true');
  try {
    await parkPointer();
    await browserCommands.emulateReducedMotion('reduce');
    const { backgroundColor } = getComputedStyle(selected.element());
    await userEvent.hover(selected.element());
    await expect.poll(() => getComputedStyle(selected.element()).backgroundImage).not.toBe('none');
    expect(getComputedStyle(selected.element()).backgroundColor).toBe(backgroundColor);
  } finally {
    await parkPointer();
    await browserCommands.emulateReducedMotion(null);
  }
});

it('S8 reveals a fully booked day with day navigation', async () => {
  const { picker } = mount();
  picker.slots = [...(picker.slots ?? []), { start: '2026-12-02T11:45:00Z', available: false }];
  const tuesday = page.getByRole('radio', { name: 'Tue 1' });
  await expect.element(tuesday).toBeVisible();
  (tuesday.element() as HTMLElement).focus();
  await userEvent.keyboard('{ArrowRight}');
  await expect.element(slot('12:45')).toBeDisabled();
  expect(picker.value).toBe('');
});

it('announces a booked day while retaining a selected time on another day', async () => {
  const { picker, form } = mount();
  picker.slots = [...(picker.slots ?? []), { start: '2026-12-03T11:00:00Z', available: false }];
  const summary = page.getByRole('status').filter({ hasText: 'Tuesday, 1 December 2026' });
  await slot('10:00').click();
  await expect.poll(() => summary.query()?.textContent).toMatch(/10:00.*10:30 Europe\/Madrid/);
  await page.getByRole('radio', { name: 'Thu 3' }).click();
  await expect.element(slot('12:00')).toBeDisabled();
  await expect
    .element(page.getByRole('status').filter({ hasText: 'No available times' }))
    .toBeVisible();
  await expect.element(summary).toBeVisible();
  expect(new FormData(form).get('appointment')).toBe(start);
  await page.getByRole('radio', { name: 'Tue 1' }).click();
  await expect
    .element(page.getByText('No available times', { exact: true }))
    .not.toBeInTheDocument();
});

it('S9: the application reads why the picker is invalid until a time is chosen', async () => {
  const mounted = mount();
  const picker = mounted.picker as typeof mounted.picker &
    Readonly<{ validity: ValidityState; validationMessage: string }>;
  picker.required = true;
  picker.invalidLabel = 'Choose a time';
  await expect.poll(() => picker.validity.valueMissing).toBe(true);
  expect(picker.validity.valid).toBe(false);
  expect(picker.validationMessage).toBe('Choose a time');

  await slot('10:00').click();
  await expect.poll(() => picker.validity.valid).toBe(true);
  expect(picker.validationMessage).toBe('');
});
