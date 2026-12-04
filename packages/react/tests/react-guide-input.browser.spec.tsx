// @spec:003-ki-input
import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { ProfileForm } from './examples/profile-form';
import { mountGuideExample } from './react-guide-fixture';

it('S8 S12 S13 S14: submits the same intent by click and Enter, validates and resets', async () => {
  await mountGuideExample(<ProfileForm />);
  const field = page.getByRole('textbox', { name: 'Name' });
  const result = page.getByRole('status', { name: 'Last submission' });
  const save = page.getByRole('button', { name: 'Save', exact: true });

  await save.click();
  await expect.element(field).toBeInvalid();
  await expect.element(result).toBeEmptyDOMElement();
  await field.fill('Ana');
  await save.click();
  await expect.element(result).toHaveTextContent('Ana (save)');

  await field.fill('Sam');
  await userEvent.keyboard('{Enter}');
  await expect.element(result).toHaveTextContent('Sam (save)');

  await page.getByRole('button', { name: 'Save profile' }).click();
  await expect.element(result).toHaveTextContent('Sam (No submitter intent)');
  await page.getByRole('button', { name: 'Reset' }).click();
  await expect.element(field).toHaveValue('');
  await expect.element(result).toBeEmptyDOMElement();
});
