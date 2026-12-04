// @spec:005-ki-select
import { assert, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { CountryPicker } from './examples/country-picker';
import { mountGuideExample } from './react-guide-fixture';

it('S6: focuses the collapsed select through the forwarded ref', async () => {
  const { surface } = await mountGuideExample(<CountryPicker />);
  const combobox = page.getByRole('combobox', { name: 'Country' });
  await expect.element(combobox).toBeVisible();
  await page.getByRole('button', { name: 'Focus country picker' }).click();
  const select = surface.querySelector('ki-select');
  assert.exists(select?.shadowRoot);
  expect(document.activeElement).toBe(select);
  expect(select.shadowRoot.activeElement).toBe(combobox.element());
  await expect.element(combobox).toHaveAttribute('aria-expanded', 'false');
});
