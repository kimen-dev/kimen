// @native:ki-toolbar
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';
import { toolbarWidths, toolbars } from './navigation-workflows-support.js';
import { action } from './overlay-support.js';

it('S1 sends the trailing toolbar actions to More actions in authored order', async () => {
  const insert = jest.fn();
  await toolbars.renderOverlay(
    <KiToolbar label="Formatting">
      <KiButton>Bold</KiButton>
      <KiButton>Italics</KiButton>
      <KiButton onClick={insert}>Insert link</KiButton>
    </KiToolbar>,
  );
  await toolbarWidths(118, [44, 44, 44]);
  expect(action('Bold')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Insert link' })).toBeNull();
  await fireEvent(action('More actions'), 'accessibilityTap');
  expect(screen.getAllByRole('menuitem').map((item) => item.props.accessibilityLabel)).toEqual([
    'Italics',
    'Insert link',
  ]);
  await fireEvent(screen.getByRole('menuitem', { name: 'Insert link' }), 'accessibilityTap');
  expect(insert).toHaveBeenCalledTimes(1);
  expect(screen.queryByRole('menuitem', { name: 'Insert link' })).toBeNull();
});
