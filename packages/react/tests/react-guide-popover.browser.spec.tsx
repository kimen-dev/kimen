// @spec:080-ki-popover
import { expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { Filters } from './examples/filters';
import { mountGuideExample } from './react-guide-fixture';

it('S4: dismisses the popover on Escape and keeps it closed after a React commit', async () => {
  const { render } = await mountGuideExample(<Filters />);
  const trigger = page.getByRole('button', { name: 'Filters' });
  // The popover sets this once it has bound the native trigger.
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  await trigger.click();
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'true');
  const field = page.getByRole('textbox', { name: 'Owner' });
  const ownerInput = await field.findElement();
  await expect.element(ownerInput).toBeVisible();
  await field.click();
  await userEvent.keyboard('{Escape}');
  await expect.element(trigger).toHaveFocus();
  render(<Filters />);
  await expect.element(trigger).toHaveAttribute('aria-expanded', 'false');
  await expect.element(ownerInput).not.toBeVisible();
});
