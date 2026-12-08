// @spec:218-ki-wizard
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectFocused } from '../../../browser-tests/release-focus';
import { defineCustomElement } from '../../../dist/components/ki-wizard.js';
import type { KiFormSubmission } from '../ki-form/ki-form';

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

function mount(value = 'Studio'): HTMLKiWizardElement {
  const element = document.createElement('ki-wizard');
  element.label = 'Set up workspace';
  element.innerHTML = `
    <ki-wizard-step step-id="workspace" label="Workspace">
      <ki-input name="workspace" label="Workspace name" required value="${value}"></ki-input>
    </ki-wizard-step>
    <ki-wizard-step step-id="review" label="Review">
      <ki-input name="contact" label="Contact" value="Ada"></ki-input>
    </ki-wizard-step>
  `;
  fixture.append(element);
  return element;
}

const next = () => page.getByRole('button', { name: 'Next' }).click();

it('S1: a valid step advances and is marked completed', async () => {
  const wizard = mount();
  await next();
  await expect.poll(() => wizard.current).toBe('review');
  await expect.poll(() => wizard.shadowRoot?.querySelector('ki-step')?.state).toBe('done');
});

it.each([
  { field: 'native', disabled: false },
  { field: 'native', disabled: true },
  { field: 'Kimen', disabled: false },
  { field: 'Kimen', disabled: true },
])(
  'S1: Enter in a $field field advances past a submitter (disabled: $disabled)',
  async ({ field, disabled }) => {
    const wizard = mount();
    const step = wizard.querySelector('ki-wizard-step');
    if (!step) throw new Error('Missing first step');
    if (field === 'native') {
      step.querySelector('ki-input')?.remove();
      step.insertAdjacentHTML(
        'beforeend',
        '<label>Workspace name <input name="workspace" required></label>',
      );
    }
    const save = document.createElement('button');
    save.type = 'submit';
    save.disabled = disabled;
    save.textContent = 'Save draft';
    let clicks = 0;
    save.addEventListener('click', () => {
      clicks += 1;
    });
    step.append(save);

    await page.getByRole('textbox', { name: 'Workspace name' }).fill('Madrid');
    await userEvent.keyboard('{Enter}');
    await expect.poll(() => wizard.current).toBe('review');
    expect((await step.getFormData()).get('workspace')).toBe('Madrid');
    expect(clicks).toBe(0);
  },
);

it('S2: Enter on Back restores the previous step and its edits', async () => {
  const wizard = mount();
  await page.getByRole('textbox', { name: /Workspace name/ }).fill('Studio B');
  await next();
  // The wizard focuses the new heading first. Focusing Back earlier loses it.
  await expectFocused(page.getByRole('heading', { name: 'Review' }));
  const back = page.getByRole('button', { name: 'Back' });
  await expect.element(back).toBeEnabled();
  (back.element() as HTMLElement).focus();
  await userEvent.keyboard('{Enter}');
  await expect.poll(() => wizard.current).toBe('workspace');
  await expect
    .element(page.getByRole('textbox', { name: /Workspace name/ }))
    .toHaveValue('Studio B');
});

it('S3: the new step is a named region with a focused heading', async () => {
  mount();
  await next();
  await expect.element(page.getByRole('region', { name: 'Review' })).toBeVisible();
  await expectFocused(page.getByRole('heading', { name: 'Review' }));
  await expectAccessible(fixture);
});

it('S4: a required field blocks Next and receives focus', async () => {
  mount('');
  await next();
  await expect.element(page.getByRole('region', { name: 'Workspace' })).toBeVisible();
  await expectFocused(page.getByRole('textbox', { name: /Workspace name/ }));
  await expect.element(page.getByRole('button', { name: 'Next' })).toBeVisible();
});

it('S5: the footer border follows the boundary token', async () => {
  const wizard = mount();
  wizard.style.setProperty('--ki-wizard-footer-border', 'rgb(27, 44, 71)');
  await expect
    .poll(() => {
      const footer = wizard.shadowRoot?.querySelector('[part="footer"]');
      return footer && getComputedStyle(footer).borderBlockStartColor;
    })
    .toBe('rgb(27, 44, 71)');
});

it('S6: Finish submits answers from every step', async () => {
  const wizard = mount();
  const values: FormData[] = [];
  wizard.addEventListener('ki-finish', (event: CustomEvent<KiFormSubmission>) =>
    values.push(event.detail.formData),
  );
  await next();
  await page.getByRole('button', { name: 'Finish' }).click();
  await expect
    .poll(() => [...(values[0] ?? [])])
    .toEqual([
      ['workspace', 'Studio'],
      ['contact', 'Ada'],
    ]);
});

it('supports schema-backed steps without remounting their fields', async () => {
  const wizard = document.createElement('ki-wizard');
  wizard.steps = [
    {
      id: 'data',
      label: 'Data source',
      schema: {
        type: 'object',
        required: ['source'],
        properties: { source: { type: 'string', title: 'Source' } },
      },
    },
    { id: 'review', label: 'Review' },
  ];
  fixture.append(wizard);
  await page.getByRole('textbox', { name: /Source/ }).fill('Analytics');
  await next();
  await expectFocused(page.getByRole('heading', { name: 'Review' }));
  await page.getByRole('button', { name: 'Back' }).click();
  await expect.element(page.getByRole('textbox', { name: /Source/ })).toHaveValue('Analytics');
});

it('Next reaches the explicit step-1 after an anonymous step', async () => {
  const wizard = document.createElement('ki-wizard');
  wizard.innerHTML = `
    <ki-wizard-step label="Details"></ki-wizard-step>
    <ki-wizard-step step-id="step-1" label="Review"></ki-wizard-step>
  `;
  fixture.append(wizard);
  await next();
  await expectFocused(page.getByRole('heading', { name: 'Review' }));
  expect(wizard.current).toBe('step-1');
});

it('a direct change to current moves focus from the previous editor to the visible heading', async () => {
  const wizard = mount();
  const editor = page.getByRole('textbox', { name: /Workspace name/ });
  await expect.element(editor).toBeVisible();
  (editor.element() as HTMLElement).focus();
  wizard.current = 'review';
  await expectFocused(page.getByRole('heading', { name: 'Review' }));
});

it('validates the maximum length of an untouched schema step default', async () => {
  const wizard = document.createElement('ki-wizard');
  wizard.steps = [
    {
      id: 'data',
      label: 'Details',
      schema: {
        type: 'object',
        properties: { code: { type: 'string', title: 'Code', default: 'long', maxLength: 3 } },
      },
    },
    { id: 'review', label: 'Review' },
  ];
  fixture.append(wizard);
  await next();
  const code = page.getByRole('textbox', { name: 'Code' });
  await expectFocused(code);
  await expect.element(code).toHaveAttribute('aria-invalid', 'true');
  await code.fill('abc');
  await next();
  await expectFocused(page.getByRole('heading', { name: 'Review' }));
});

it('reserves configured IDs when two generated steps request the same ID', async () => {
  const wizard = document.createElement('ki-wizard');
  wizard.steps = [
    { id: 'step-1', label: 'Details' },
    { id: 'step-1', label: 'Review' },
  ];
  fixture.append(wizard);
  await next();
  await expectFocused(page.getByRole('heading', { name: 'Review' }));
  expect(wizard.current).toBe('step-2');
});

it('returns to linear navigation when the false override is removed', async () => {
  const wizard = mount('');
  await expect.element(page.getByRole('region', { name: 'Workspace' })).toBeVisible();
  wizard.setAttribute('linear', 'false');
  await expect.poll(() => wizard.linear).toBe(false);
  wizard.removeAttribute('linear');
  await next();
  await expectFocused(page.getByRole('textbox', { name: /Workspace name/ }));
  expect(wizard.current).toBe('workspace');
});

it('S7: a step arriving after the first render becomes current without taking focus', async () => {
  fixture.innerHTML = '<input aria-label="Page search"><ki-wizard></ki-wizard>';
  const wizard = fixture.querySelector('ki-wizard');
  const search = fixture.querySelector('input');
  await expect.poll(() => Boolean(wizard?.shadowRoot?.querySelector('slot'))).toBe(true);
  search?.focus();
  wizard?.insertAdjacentHTML(
    'beforeend',
    '<ki-wizard-step step-id="workspace" label="Workspace"></ki-wizard-step>',
  );

  await expect.element(page.getByRole('region', { name: 'Workspace' })).toBeVisible();
  await expect.poll(() => wizard?.current).toBe('workspace');
  // Navigation focus is queued after rendering the visible step.
  await new Promise<number>((resolve) => requestAnimationFrame(resolve));
  await new Promise<number>((resolve) => requestAnimationFrame(resolve));
  expect(document.activeElement).toBe(search);
});
