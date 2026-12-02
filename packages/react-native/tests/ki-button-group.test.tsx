// @native:ki-button-group
// @spec:083-ki-button-group
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { View } from 'react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiButtonGroup } from '@kimen/react-native/ki-button-group';
import { KiIcon } from '@kimen/react-native/ki-icon';
import { KiIconButton } from '@kimen/react-native/ki-icon-button';
import { tokens } from '@kimen/react-native/theme/onmars/ki-button-group';
import { navigationThemed, renderNavigation } from './navigation-support.js';
import { first, hosts, state, styles } from './support.js';

const groups = [tokens];

it('S1 S2 S3 separates or joins actions and applies the group sizing policy', async () => {
  const view = await renderNavigation(
    <KiButtonGroup label="Editing">
      <KiButton variant="primary" size="sm">
        Undo
      </KiButton>
      <KiButton>Redo</KiButton>
    </KiButtonGroup>,
    groups,
  );
  expect(styles(first(hosts('View'))).gap).toBeGreaterThan(0);
  await view.rerender(
    navigationThemed(
      <KiButtonGroup label="Editing" attached size="lg">
        <KiButton variant="primary" size="sm">
          Undo
        </KiButton>
        <KiButton>Redo</KiButton>
        <KiIconButton label="More options">
          <KiIcon name="ellipsis" />
        </KiIconButton>
      </KiButtonGroup>,
      groups,
    ),
  );
  const undo = screen.getByRole('button', { name: 'Undo' });
  const redo = screen.getByRole('button', { name: 'Redo' });
  const more = screen.getByRole('button', { name: 'More options' });
  expect(styles(undo).minHeight).toBe(styles(redo).minHeight);
  expect(styles(redo).minHeight).toBe(styles(more).minHeight);
  expect(styles(first(hosts('View'))).gap).toBeLessThan(1);
});

it('S5 S6 S7 S8 S9 S10 S11 leaves platform focus to individually named actions', async () => {
  const action = jest.fn();
  const content = (
    <>
      <KiIconButton label="Bold" toggle selected>
        <KiIcon name="bold" />
      </KiIconButton>
      <KiButton disabled onClick={action}>
        Italic
      </KiButton>
      <View role="separator" />
      <KiButton onClick={action}>Underline</KiButton>
    </>
  );
  const view = await renderNavigation(
    <KiButtonGroup label="Formatting" toolbar>
      {content}
    </KiButtonGroup>,
    groups,
    { tokens: { 'ki-button-group-bg': '#fafafa', 'ki-button-group-divider': '#202020' } },
  );
  const root = first(hosts('View'));
  expect(first(hosts('View').filter(({ props }) => props.role === 'toolbar')).props).toMatchObject({
    accessibilityLabel: 'Formatting',
  });
  expect(styles(root)).toMatchObject({ backgroundColor: '#fafafa' });
  expect(hosts('View').some((node) => styles(node).backgroundColor === '#202020')).toBe(true);
  expect(state(screen.getByRole('togglebutton', { name: 'Bold' })).checked).toBe(true);
  const unavailable = screen.getByRole('button', { name: 'Italic', disabled: true });
  expect(unavailable.props.focusable).toBe(false);
  await fireEvent.press(unavailable);
  await fireEvent.press(screen.getByRole('button', { name: 'Underline' }));
  expect(action).toHaveBeenCalledTimes(1);
  await view.rerender(
    navigationThemed(<KiButtonGroup label="Formatting">{content}</KiButtonGroup>, groups),
  );
  expect(
    first(hosts('View').filter(({ props }) => props.role === 'group')).props.accessibilityLabel,
  ).toBe('Formatting');
  expect(screen.getAllByRole('button').map((button) => button.props.focusable)).toEqual([
    false,
    true,
  ]);
});
