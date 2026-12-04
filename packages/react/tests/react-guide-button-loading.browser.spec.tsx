// @spec:046-button-loading
import { assert, expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { LoadingStatus } from './examples/loading-status';
import { mountGuideExample } from './react-guide-fixture';

it('S12 S13: keeps the localized saving message in the button status', async () => {
  const { render, surface } = await mountGuideExample(
    <LoadingStatus loading={false} saving={false} />,
  );
  const button = page.getByRole('button', { name: 'Guardar' });
  const buttonStatus = () =>
    surface.querySelector('ki-button')?.shadowRoot?.querySelector('[role="status"]');

  await expect.element(button).toBeVisible();
  const region = buttonStatus();
  assert.exists(region);
  expect(region.textContent).toBe('');
  render(<LoadingStatus loading={false} saving />);
  await expect.poll(() => region.textContent).toBe('Guardando');
  expect(buttonStatus()).toBe(region);
  await expect.element(button).toHaveAccessibleName('Guardar');
  render(<LoadingStatus loading={false} saving={false} />);
  await expect.poll(() => region.textContent).toBe('');
});
