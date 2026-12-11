// @spec:012-ki-dialog
import baseCss from '@kimen/tokens/css/base?raw';
import coreCss from '@kimen/tokens/css/core?raw';
import dialogCss from '@kimen/tokens/css/ki-dialog?raw';
import inputCss from '@kimen/tokens/css/ki-input?raw';
import selectCss from '@kimen/tokens/css/ki-select?raw';
import { afterEach, beforeAll, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { defineCustomElement as defineKiDialog } from '../dist/components/ki-dialog.js';
import { defineCustomElement as defineKiInput } from '../dist/components/ki-input.js';
import { defineCustomElement as defineKiOption } from '../dist/components/ki-option.js';
import { defineCustomElement as defineKiSelect } from '../dist/components/ki-select.js';
import { settleEntryMotion } from './axe';

beforeAll(() => {
  defineKiDialog();
  defineKiInput();
  defineKiOption();
  defineKiSelect();
});

afterEach(() => {
  document.body.replaceChildren();
});

async function mountForm(): Promise<{ input: HTMLElement; select: HTMLElement }> {
  const styles = document.createElement('style');
  styles.textContent = `${baseCss}\n${coreCss}\n${inputCss}\n${selectCss}\n${dialogCss}`;
  const fixture = document.createElement('main');
  fixture.innerHTML = `
    <ki-dialog open heading="Create resource">
      <form id="create">
        <ki-select label="Type" name="kind" help-text="Where the resource lives.">
          <ki-option value="bucket">Bucket</ki-option>
        </ki-select>
        <ki-input label="Name" name="name" help-text="Lowercase letters, digits and hyphens."></ki-input>
      </form>
    </ki-dialog>`;
  document.body.append(styles, fixture);
  await expect.element(page.getByRole('dialog', { name: 'Create resource' })).toBeVisible();
  await settleEntryMotion();
  const input = fixture.querySelector<HTMLElement>('ki-input');
  const select = fixture.querySelector<HTMLElement>('ki-select');
  if (!input || !select) throw new Error('Missing form fields');
  return { input, select };
}

function textAlign(host: HTMLElement, part: string): string {
  const element = host.shadowRoot?.querySelector<HTMLElement>(`[part="${part}"]`);
  if (!element) throw new Error(`Missing ${part} part on ${host.localName}`);
  return getComputedStyle(element).textAlign;
}

it('S26 keeps the labels and help text of fields in a dialog start-aligned', async () => {
  const { input, select } = await mountForm();
  const body = document
    .querySelector('ki-dialog')
    ?.shadowRoot?.querySelector<HTMLElement>('[part="body"]');
  expect(body && getComputedStyle(body).textAlign, 'the dialog body stays centred').toBe('center');

  for (const host of [input, select]) {
    for (const part of ['label', 'help']) {
      expect(textAlign(host, part), `${host.localName} ${part}`).toMatch(/^(start|left)$/u);
    }
  }
});

it('S26 lets author CSS on a field replace the start alignment', async () => {
  const { input } = await mountForm();
  input.style.textAlign = 'center';
  expect(textAlign(input, 'label')).toBe('center');
  expect(textAlign(input, 'help')).toBe('center');
});
