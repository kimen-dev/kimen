// @spec:112-input-variants
import { afterAll, afterEach, beforeAll, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { reactGuideExample, recordGuideSubmissions } from './doc-react-guide';
import { installKimen, mount, uninstallKimen, unmountAll } from './modes';

beforeAll(installKimen);
afterEach(unmountAll);
afterAll(uninstallKimen);

it('S3 S5: the React guide caps the input and preserves the invalid textarea draft', async () => {
  const fixture = await mount(reactGuideExample('label="Reference code"'));
  const form = fixture.querySelector('form');
  const input = fixture.querySelector('ki-input');
  const textarea = fixture.querySelector<
    HTMLKiTextareaElement & {
      readonly validity: ValidityState;
      readonly validationMessage: string;
    }
  >('ki-textarea');
  const field = input?.shadowRoot?.querySelector('[part="field"]');
  if (!form || !input || !textarea || !field) throw new Error('Missing guide form controls');
  const submissions = recordGuideSubmissions(form);
  const code = page.getByRole('textbox', { name: 'Reference code' });
  const note = page.getByRole('textbox', { name: 'Short note' });
  const save = page.getByRole('button', { name: 'Save note' });

  fixture.tabIndex = -1;
  fixture.focus();
  await userEvent.tab();
  expect(input.shadowRoot?.activeElement).toBe(code.element());
  await expect.poll(() => getComputedStyle(field).outlineStyle).toBe('solid');
  await expect
    .poll(() => Number.parseFloat(getComputedStyle(field).outlineWidth))
    .toBeGreaterThan(0);
  await userEvent.keyboard('ABCD');
  await expect.element(code).toHaveValue('ABC');

  await note.click();
  await userEvent.keyboard('ABCD');
  await expect.element(note).toHaveValue('ABCD');
  const lengthMessage = 'Shorten the text to fit the character limit.';
  expect(textarea.validity.tooLong).toBe(true);
  expect(textarea.validationMessage).toBe(lengthMessage);
  await save.click();
  expect(submissions).toEqual([]);
  await expect.element(page.getByText(lengthMessage, { exact: true })).toBeVisible();
  await expect.element(note).toHaveValue('ABCD');

  await note.fill('XYZ');
  await save.click();
  expect(submissions.map((data) => Array.from(data))).toEqual([
    [
      ['code', 'ABC'],
      ['note', 'XYZ'],
    ],
  ]);
});
