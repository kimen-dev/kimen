// @spec:012-ki-dialog
import { assert, expect, it } from 'vitest';
import { page, userEvent } from 'vitest/browser';
import { DialogFields } from './examples/dialog-fields';
import { mountGuideExample } from './react-guide-fixture';

it('S6 S7 S9: fills the slotted form, contains focus and restores the opener', async () => {
  await mountGuideExample(<DialogFields />);
  const opener = page.getByRole('button', { name: 'Edit decision' });
  (await opener.findElement()).focus();
  await userEvent.keyboard('{Enter}');

  const host = page.getByTestId('decision-dialog');
  const modal = host.getByRole('dialog', { name: 'Edit decision' });
  const title = host.getByRole('textbox', { name: 'Title' });
  const save = host.getByRole('button', { name: 'Save' });
  const nativeDialog = await modal.findElement();
  assert.instanceOf(nativeDialog, HTMLDialogElement);
  await expect.element(nativeDialog).toBeVisible();
  const saveButton = await save.findElement();
  assert.instanceOf(saveButton, HTMLButtonElement);
  // An explicit stop includes the native button in macOS WebKit's Tab order.
  saveButton.tabIndex = 0;
  await expect.element(title).toHaveFocus();
  await title.fill('Updated decision');
  const form = title.element().closest('form');
  assert.isNotNull(form);
  expect(Array.from(new FormData(form))).toEqual([['title', 'Updated decision']]);
  await userEvent.keyboard('{Tab}');
  await expect.element(save).toHaveFocus();
  await userEvent.keyboard('{Tab}');
  await expect.element(title).toHaveFocus();
  await userEvent.keyboard('{Shift>}{Tab}{/Shift}');
  await expect.element(save).toHaveFocus();

  await save.click();
  await expect
    .element(page.getByRole('status', { name: 'Saved decision' }))
    .toHaveTextContent('Updated decision');
  await expect.element(nativeDialog).not.toBeVisible();
  expect(nativeDialog.open).toBe(false);
  await expect.element(opener).toHaveFocus();
});
