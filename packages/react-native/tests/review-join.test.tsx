import { expect, it } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { KiButtonGroup } from '@kimen/react-native/ki-button-group';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { renderNavigation } from './navigation-support.js';
import { navigationGroups } from './review-support.js';
import { first, styles } from './support.js';

it('R9 xs joined icons paint all the way to their individual touch-target edges', async () => {
  await renderNavigation(
    <KiButtonGroup label="History" attached size="xs">
      <KiIconButton label="Undo" />
      <KiIconButton label="Redo" />
    </KiButtonGroup>,
    navigationGroups,
  );
  const undo = screen.getByRole('button', { name: 'Undo' });
  const redo = screen.getByRole('button', { name: 'Redo' });
  expect(styles(undo)).toMatchObject({ minWidth: 44, minHeight: 44 });
  expect(styles(redo)).toMatchObject({ minWidth: 44, minHeight: 44 });
  const painted = (button: typeof undo) =>
    styles(
      first(
        button.queryAll(
          (node) => node !== button && typeof styles(node).backgroundColor === 'string',
        ),
      ),
    );
  expect(painted(undo)).toMatchObject({
    width: 44,
    borderTopEndRadius: 0,
    borderBottomEndRadius: 0,
  });
  expect(painted(redo)).toMatchObject({
    width: 44,
    borderTopStartRadius: 0,
    borderBottomStartRadius: 0,
  });
  expect(painted(undo).borderRadius).toBeGreaterThan(0);
  expect(
    styles(first([redo.parent].flatMap((node) => (node ? [node] : [])))).marginStart ?? 0,
  ).toBe(0);
});
