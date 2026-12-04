// @native:ki-user-menu
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { fireEvent } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { KiUserMenu } from '@kimen/react-native/ki-user-menu';
import { accounts } from './navigation-workflows-support.js';
import { action, mockScreenReaderTarget, modal, modalContainer } from './overlay-support.js';

it('S2 restores the profile button after iOS accessibility escape', async () => {
  jest.replaceProperty(Platform, 'OS', 'ios');
  const target = mockScreenReaderTarget('Account: Mars, M');
  try {
    await accounts.renderOverlay(<KiUserMenu name="Mars" />);
    await fireEvent.press(action('Account: Mars, M'));
    await fireEvent(modal(), 'show');
    const onDismiss = modal().props.onDismiss as () => void;
    await fireEvent(modalContainer(), 'accessibilityEscape');
    onDismiss();
    expect(target.focus).toHaveBeenLastCalledWith(target.nativeTag);
  } finally {
    target.restore();
  }
});
