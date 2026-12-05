import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { CatalogStatus } from './examples/catalog-status';
import { mountGuideExample } from './react-guide-fixture';

it('renders both wrapper subpaths and updates React state on a cold start', async () => {
  await mountGuideExample(<CatalogStatus />);
  const checkbox = page.getByRole('checkbox', { name: 'Include archived entries' });

  expect(customElements.get('ki-badge')).toBeDefined();
  await expect.element(page.getByText('Active entries', { exact: true })).toBeVisible();
  await expect.element(checkbox).not.toBeChecked();
  await checkbox.click();
  await expect.element(checkbox).toBeChecked();
  await expect.element(page.getByText('All entries', { exact: true })).toBeVisible();
});
