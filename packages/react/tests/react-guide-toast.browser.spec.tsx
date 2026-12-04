// @spec:049-ki-toast
import { expect, it, vi } from 'vitest';
import { page } from 'vitest/browser';
import { ArchiveNotice } from './examples/archive-notice';
import { mountGuideExample } from './react-guide-fixture';

it.each([
  { id: 'S10', action: 'Undo' },
  { id: 'S9', action: 'Dismiss' },
])('$id: keeps the toast dismissed after $action and a React commit', async ({ action }) => {
  const undoUntil = Date.now() + 60_000;
  const onUndo = vi.fn();
  const { render, surface } = await mountGuideExample(
    <ArchiveNotice undoUntil={undoUntil} onUndo={onUndo} />,
  );

  const undoButton = await page.getByRole('button', { name: 'Undo' }).findElement();
  await expect.element(undoButton).toBeVisible();
  await page.getByRole('button', { name: action }).click();
  expect(onUndo).toHaveBeenCalledTimes(action === 'Undo' ? 1 : 0);
  render(<ArchiveNotice undoUntil={undoUntil} onUndo={() => undefined} />);
  await expect.poll(() => surface.querySelector('ki-toast')?.hasAttribute('dismissed')).toBe(true);
  await expect.element(undoButton).not.toBeVisible();
});

it('keeps the toast action available until the host deadline', async () => {
  const onUndo = vi.fn();
  const { render, surface } = await mountGuideExample(
    <ArchiveNotice undoUntil={Date.now() + 60_000} onUndo={onUndo} />,
  );
  const undoButton = await page.getByRole('button', { name: 'Undo' }).findElement();
  await expect.element(undoButton).toBeVisible();
  render(<ArchiveNotice undoUntil={Date.now() - 1} onUndo={onUndo} />);
  await expect.poll(() => surface.querySelector('ki-toast')?.hasAttribute('dismissed')).toBe(true);
  await expect.element(undoButton).not.toBeVisible();
  expect(onUndo).not.toHaveBeenCalled();
});
