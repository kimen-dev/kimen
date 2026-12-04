// @spec:034-framework-wrappers
import { expect, it } from 'vitest';
import { page } from 'vitest/browser';
import { Notifications } from './examples/notifications';
import { mountGuideExample } from './react-guide-fixture';

it('S7: accepts switch input into React state', async () => {
  const { render } = await mountGuideExample(<Notifications />);
  const control = page.getByRole('switch', { name: 'Email notifications' });
  await expect.element(control).not.toBeChecked();
  await control.click();
  await expect.element(control).toBeChecked();
  render(<Notifications />);
  await expect.element(control).toBeChecked();
});
