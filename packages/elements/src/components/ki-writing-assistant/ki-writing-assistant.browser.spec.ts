// @spec:231-ki-writing-assistant
import tokensCss from '@kimen/tokens/css?raw';
import { afterAll, afterEach, beforeAll, expect, it, vi } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { expectAccessible } from '../../../browser-tests/axe';
import { expectTokenPaint } from '../../../browser-tests/token-paint';
import { defineCustomElement } from '../../../dist/components/ki-writing-assistant.js';
import { defineCustomElement as defineTextarea } from '../../../dist/components/ki-textarea.js';

const styles = document.createElement('style');
const fixture = document.createElement('main');

beforeAll(() => {
  defineCustomElement();
  defineTextarea();
  styles.textContent = tokensCss;
  document.head.append(styles);
  document.body.append(fixture);
});

afterEach(() => {
  fixture.replaceChildren();
  vi.restoreAllMocks();
  vi.unstubAllGlobals();
});

afterAll(() => {
  fixture.remove();
  styles.remove();
});

function mount() {
  const field = document.createElement('ki-textarea');
  field.id = 'summary-editor';
  field.label = 'Release summary';
  field.value = 'Original text';
  const assistant = document.createElement('ki-writing-assistant');
  assistant.setAttribute('for', field.id);
  fixture.append(field, assistant);
  return { field, assistant };
}

it('S1: commits a rewrite on accept and restores the original on Previous', async () => {
  const { field, assistant } = mount();
  assistant.suggestion = 'Revised text';
  await page.getByRole('button', { name: 'Accept suggestion' }).click();
  await expect.poll(() => field.value).toBe('Revised text');
  await page.getByRole('button', { name: 'Previous version' }).click();
  await expect.poll(() => field.value).toBe('Original text');
});

it('S2: keyboard shortcuts move backwards and forwards in history', async () => {
  const { field, assistant } = mount();
  field.value = 'Next';
  assistant.versions = ['Previous', 'Next'];
  const editor = page.getByRole('textbox', { name: 'Release summary' });
  await expect.element(editor).toHaveValue('Next');
  (editor.element() as HTMLElement).focus();
  await userEvent.keyboard('{Control>}{Shift>}z{/Shift}{/Control}');
  await expect.element(editor).toHaveValue('Previous');
  await userEvent.keyboard('{Control>}y{/Control}');
  await expect.element(editor).toHaveValue('Next');
});

it('S3: marks and locks the editor while keeping Stop reachable', async () => {
  const { field, assistant } = mount();
  assistant.loading = true;
  await expect.element(page.getByRole('button', { name: 'Stop' })).toBeEnabled();
  await expect.poll(() => field.readonly).toBe(true);
  expect(field.getAttribute('aria-busy')).toBe('true');
  await expectAccessible(fixture);
  assistant.loading = false;
  await expect.poll(() => field.readonly).toBe(false);
  expect(field.hasAttribute('aria-busy')).toBe(false);
});

it('S4: dismisses a rejected suggestion without changing the field', async () => {
  const { field, assistant } = mount();
  assistant.suggestion = 'Revised text';
  await page.getByRole('button', { name: 'Reject suggestion' }).click();
  expect(field.value).toBe('Original text');
  await expect.element(page.getByText('Revised text', { exact: true })).not.toBeInTheDocument();
});

it('S5: requests a length action with current editor text', async () => {
  const { assistant } = mount();
  const action = vi.fn();
  assistant.addEventListener('ki-writing-action', action);
  await page.getByRole('button', { name: 'Writing assistant' }).click();
  await page.getByRole('menuitem', { name: 'Make it shorter' }).click();
  expect(action).toHaveBeenCalledWith(
    expect.objectContaining({
      detail: { id: 'shorter', value: 'Original text' },
    }),
  );
});

it('S6: displays both sides as literal text', async () => {
  const { assistant } = mount();
  assistant.suggestion = '<b>Revised text</b>';
  await expect.element(page.getByText('Original text', { exact: true })).toBeVisible();
  await expect.element(page.getByText('<b>Revised text</b>', { exact: true })).toBeVisible();
  expect(assistant.shadowRoot?.querySelector('ins b')).toBeNull();
});

it('S7: repaints the toolbar from its surface token', async () => {
  const { assistant } = mount();
  await expect.element(page.getByRole('button', { name: 'Writing assistant' })).toBeVisible();
  expectTokenPaint(assistant, 'toolbar', '--ki-writing-assistant-toolbar-bg', 'backgroundColor');
});

it('reports a tone option with its parent action', async () => {
  const { assistant } = mount();
  const action = vi.fn();
  assistant.addEventListener('ki-writing-action', action);
  await page.getByRole('button', { name: 'Writing assistant' }).click();
  await page.getByRole('menuitem', { name: 'Change tone' }).click();
  await page.getByRole('menuitem', { name: 'Friendly' }).click();
  expect(action).toHaveBeenCalledWith(
    expect.objectContaining({
      detail: { id: 'tone', option: 'friendly', value: 'Original text' },
    }),
  );
});
