// @spec:217-ki-form
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { defineCustomElement } from '../../../dist/components/ki-form.js';
import type { KiFormResponse, KiFormSubmission } from './ki-form';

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

function mount(city = 'Madrid'): HTMLKiFormElement {
  const form = document.createElement('ki-form');
  form.heading = 'Address';
  form.innerHTML = `<ki-input label="City" name="city" required value="${city}"></ki-input>`;
  fixture.append(form);
  return form;
}

it('S1: submitting authored fields carries their values', async () => {
  const form = mount();
  const values: string[] = [];
  form.addEventListener('ki-submit', (event: CustomEvent<KiFormSubmission>) => {
    const city = event.detail.formData.get('city');
    if (typeof city === 'string') values.push(city);
  });
  await page.getByRole('button', { name: 'Submit' }).click();
  expect(values).toEqual(['Madrid']);
});

it('S2: Enter submits through the action once', async () => {
  const form = mount();
  let submissions = 0;
  form.addEventListener('ki-submit', () => {
    submissions++;
  });
  const button = page.getByRole('button', { name: 'Submit' });
  await expect.element(button).toBeVisible();
  (button.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(submissions).toBe(1);
});

it('S3: an invalid form announces errors and focuses the first field', async () => {
  const form = mount('');
  let submissions = 0;
  form.addEventListener('ki-submit', () => {
    submissions++;
  });
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect.element(page.getByText('Check the following fields')).toBeVisible();
  await expect.element(page.getByRole('textbox', { name: /City/ })).toHaveFocus();
  expect(submissions).toBe(0);
  await expectAccessible(fixture);
});

it('S4: reset restores the authored initial value', async () => {
  mount();
  const field = page.getByRole('textbox', { name: /City/ });
  await field.fill('Lisbon');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect.element(field).toHaveValue('Madrid');
});

it('S5: the field grid renders with the gap token', async () => {
  const form = mount();
  form.fieldGrid = true;
  form.style.setProperty('--ki-form-gap', '19px');
  await expect
    .poll(() => {
      const grid = form.querySelector('.form-fields');
      return grid && getComputedStyle(grid).columnGap;
    })
    .toBe('19px');
});

it('S6: schema submission carries native typed answers and announces acceptance', async () => {
  const form = document.createElement('ki-form');
  form.schema = {
    type: 'object',
    properties: {
      replicas: { type: 'integer', title: 'Replicas', default: 2 },
      notify: { type: 'boolean', title: 'Notify', default: false },
    },
    required: ['replicas', 'notify'],
  };
  const responses: KiFormResponse[] = [];
  form.addEventListener('ki-respond', (event: CustomEvent<KiFormResponse>) =>
    responses.push(event.detail),
  );
  fixture.append(form);
  await page.getByRole('button', { name: 'Submit' }).click();
  expect(responses).toEqual([{ action: 'accept', content: { replicas: 2, notify: false } }]);
  await expect.element(page.getByText('Form submitted')).toBeVisible();
  await page.getByRole('button', { name: 'Decline' }).click();
  await page.getByRole('button', { name: 'Cancel' }).click();
  expect(responses.slice(1)).toEqual([{ action: 'decline' }, { action: 'cancel' }]);
});

it('rejects fractions for schema integer fields', async () => {
  const form = document.createElement('ki-form');
  form.schema = {
    type: 'object',
    properties: { count: { type: 'integer', title: 'Count', default: 1.5 } },
  };
  fixture.append(form);
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect.element(page.getByText('Enter a whole number.')).toBeVisible();
  await expect.element(page.getByRole('spinbutton', { name: 'Count' })).toHaveFocus();
});
