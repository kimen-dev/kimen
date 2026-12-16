// @spec:217-ki-form
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectFocused, releaseFocus } from '../../../browser-tests/release-focus';
import { defineCustomElement } from '../../../dist/components/ki-form.js';
import { isSchemaEmail, normalizeSchemaEmail } from './ki-form.email.js';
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
  releaseFocus();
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

it.each(['field', 'action'])('S2: Enter on the %s submits once', async (from) => {
  const form = mount();
  let submissions = 0;
  form.addEventListener('ki-submit', () => {
    submissions++;
  });
  const target =
    from === 'field'
      ? page.getByRole('textbox', { name: /City/ })
      : page.getByRole('button', { name: 'Submit' });
  await expect.element(target).toBeVisible();
  (target.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(submissions).toBe(1);
});

it('S2: Enter uses the first associated submit button in tree order', async () => {
  const form = mount();
  const draft = document.createElement('button');
  draft.type = 'submit';
  draft.disabled = true;
  draft.textContent = 'Save draft';
  const namedField = document.createElement('input');
  namedField.type = 'hidden';
  namedField.name = 'prepend';
  form.append(draft, namedField);
  const values: (FormDataEntryValue | null)[] = [];
  form.addEventListener('ki-submit', (event: CustomEvent<KiFormSubmission>) => {
    values.push(event.detail.formData.get('city'));
  });
  const city = page.getByRole('textbox', { name: /City/ });
  await expect.element(city).toBeVisible();
  (city.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  expect(values).toEqual(['Madrid']);

  // HTML §4.10.22.2 uses the first submit button with this form owner, even outside the form.
  // https://html.spec.whatwg.org/multipage/form-control-infrastructure.html#implicit-submission
  const owner = draft.form;
  if (!owner) throw new Error('The draft submitter is missing a form owner.');
  const external = draft.cloneNode(true) as HTMLButtonElement;
  external.setAttribute('form', owner.id);
  fixture.prepend(external);
  expect(external.form).toBe(owner);
  await userEvent.keyboard('{Enter}');
  expect(values).toEqual(['Madrid']);
});

it('S3: an invalid form announces errors and focuses the first field', async () => {
  const form = mount('');
  const postal = document.createElement('ki-input');
  postal.label = 'Postal code';
  postal.name = 'postal';
  postal.required = true;
  form.append(postal);
  let submissions = 0;
  form.addEventListener('ki-submit', () => {
    submissions++;
  });
  await page.getByRole('button', { name: 'Submit' }).click();
  await expect.element(page.getByText('Check the following fields')).toBeVisible();
  expect(page.getByRole('alert').elements()).toHaveLength(1);
  await expectFocused(page.getByRole('textbox', { name: /City/ }));
  await page.getByRole('button', { name: 'Postal code' }).click();
  await expectFocused(page.getByRole('textbox', { name: /Postal code/ }));
  expect(submissions).toBe(0);
  await expectAccessible(fixture);
});

it('S4: built-in reset restores the initial value of a field named reset', async () => {
  const form = mount();
  form.querySelector('ki-input')?.setAttribute('name', 'reset');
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
      const grid = form.shadowRoot?.querySelector('.form-fields');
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

it.each([
  'Alice.Smith+news@EXAMPLE.ORG',
  'a..b@localhost',
  'a@-example.org',
  'a@example..org',
  'ſ@example.org',
  'K@example.org',
  '\u00a0alice@example.org',
  ' \talice@exam\r\nple.org ',
  '',
])('S6 compares portable email validation with the built form for %j', async (value) => {
  const form = document.createElement('ki-form');
  form.schema = {
    type: 'object',
    required: ['email'],
    properties: { email: { type: 'string', title: 'Email', format: 'email' } },
  };
  form.value = { email: value };
  fixture.append(form);
  await expect.element(page.getByRole('textbox', { name: /Email/u })).toBeVisible();
  expect(await form.validate(false)).toBe(isSchemaEmail(normalizeSchemaEmail(value)));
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
  await expectFocused(page.getByRole('spinbutton', { name: 'Count' }));
});

it('preserves authored native submit, validity and reset for fields named like form methods', async () => {
  const form = document.createElement('ki-form');
  form.innerHTML = `
    <fieldset><input name="checkValidity" aria-label="City" required value="Madrid"></fieldset>
    <input name="reset" aria-label="Country" value="Spain">
    <button slot="actions" name="submitter" value="custom" type="submit">Save address</button>
    <button slot="actions" type="reset">Reset address</button>
  `;
  fixture.append(form);
  const submissions: FormData[] = [];
  form.addEventListener('ki-submit', (event: CustomEvent<KiFormSubmission>) =>
    submissions.push(event.detail.formData),
  );
  const field = page.getByRole('textbox', { name: 'City' });
  await field.fill('');
  await page.getByRole('button', { name: 'Save address' }).click();
  await expectFocused(field);
  expect(submissions).toHaveLength(0);
  await page.getByRole('button', { name: 'Reset address' }).click();
  await expect.element(field).toHaveValue('Madrid');
  await page.getByRole('button', { name: 'Save address' }).click();
  expect([...(submissions[0] ?? [])]).toEqual([
    ['checkValidity', 'Madrid'],
    ['reset', 'Spain'],
    ['submitter', 'custom'],
  ]);
});

it('validates an integer beside a schema field named elements', async () => {
  const form = document.createElement('ki-form');
  form.schema = {
    type: 'object',
    properties: {
      elements: { type: 'string', default: 'keep me' },
      count: { type: 'integer', title: 'Count', default: 1.5 },
    },
  };
  fixture.append(form);
  const submissions: FormData[] = [];
  form.addEventListener('ki-submit', (event: CustomEvent<KiFormSubmission>) =>
    submissions.push(event.detail.formData),
  );
  const submit = page.getByRole('button', { name: 'Submit' });
  await submit.click();
  const count = page.getByRole('spinbutton', { name: 'Count' });
  await expectFocused(count);
  expect(submissions).toHaveLength(0);
  await count.fill('2');
  await submit.click();
  expect(submissions[0]?.get('elements')).toBe('keep me');
  expect(submissions[0]?.get('count')).toBe('2');
});

it('blocks an unchanged prefill shorter than its schema allows', async () => {
  const form = document.createElement('ki-form');
  form.schema = {
    type: 'object',
    properties: { city: { type: 'string', title: 'City', minLength: 3 } },
  };
  form.value = { city: 'ab' };
  const responses: KiFormResponse[] = [];
  form.addEventListener('ki-respond', (event: CustomEvent<KiFormResponse>) =>
    responses.push(event.detail),
  );
  fixture.append(form);
  const submit = page.getByRole('button', { name: 'Submit' });
  const city = page.getByRole('textbox', { name: 'City' });
  await submit.click();
  await expectFocused(city);
  await expect.element(city).toHaveAttribute('aria-invalid', 'true');
  expect(responses).toEqual([]);
  await city.fill('Madrid');
  await submit.click();
  expect(responses).toEqual([{ action: 'accept', content: { city: 'Madrid' } }]);
});

it('uses the flat card surface and its hairline for the form container', async () => {
  mount();
  const reference = document.createElement('span');
  reference.style.backgroundColor = 'var(--ki-card-bg)';
  reference.style.border = 'var(--ki-card-border-width) solid var(--ki-card-border-color)';
  fixture.append(reference);
  await expect.element(page.getByRole('form', { name: 'Address' })).toBeVisible();
  const frame = page.getByRole('form', { name: 'Address' }).element();
  const expected = getComputedStyle(reference);
  const actual = getComputedStyle(frame);
  expect(actual.backgroundColor).toBe(expected.backgroundColor);
  expect(actual.borderBlockStartWidth).toBe(expected.borderBlockStartWidth);
  expect(actual.boxShadow).toBe('none');
});

it('restores the built-in actions when their false override is removed', async () => {
  const form = mount();
  const submit = page.getByRole('button', { name: 'Submit' });
  form.setAttribute('show-actions', 'false');
  await expect.element(submit).not.toBeInTheDocument();
  form.removeAttribute('show-actions');
  await expect.element(submit).toBeVisible();
});
