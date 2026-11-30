// @spec:218-ki-wizard
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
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
    <ki-wizard-step step-id="review" label="Review">Check the workspace settings.</ki-wizard-step>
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

it('S2: Enter on Back restores the previous step and its edits', async () => {
  const wizard = mount();
  await page.getByRole('textbox', { name: /Workspace name/ }).fill('Studio B');
  await next();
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
  await expect.element(page.getByRole('heading', { name: 'Review' })).toHaveFocus();
  await expectAccessible(fixture);
});

it('S4: a required field blocks Next and receives focus', async () => {
  mount('');
  await next();
  await expect.element(page.getByRole('region', { name: 'Workspace' })).toBeVisible();
  await expect.element(page.getByRole('textbox', { name: /Workspace name/ })).toHaveFocus();
  await expect.element(page.getByRole('button', { name: 'Next' })).toBeVisible();
});

it('S5: the footer border follows the boundary token', async () => {
  const wizard = mount();
  wizard.style.setProperty('--ki-wizard-footer-border', 'rgb(27, 44, 71)');
  await expect
    .poll(() => {
      const footer = wizard.shadowRoot?.querySelector('footer');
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
  await expect.poll(() => values[0]?.get('workspace')).toBe('Studio');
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
  await expect.element(page.getByRole('heading', { name: 'Review' })).toHaveFocus();
  await page.getByRole('button', { name: 'Back' }).click();
  await expect.element(page.getByRole('textbox', { name: /Source/ })).toHaveValue('Analytics');
});
