// @native:ki-user-menu
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { KiUserMenu } from '@kimen/react-native/ki-user-menu';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { accounts } from './navigation-workflows-support.js';
import { action, modalContainer } from './overlay-support.js';
import { state } from './support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S4 shows the account name and dismisses a cold opening through accessibility escape', async () => {
  const release = holdLazyImports();
  await accounts.renderOverlay(<KiUserMenu name="Studio Operator" open />);
  const opener = () => action('Account: Studio Operator, SO');
  expect(state(opener())).toMatchObject({ expanded: false, busy: true });
  expect(action('Close')).toBeOnTheScreen();
  expect(screen.getByText('Studio Operator')).toBeOnTheScreen();
  expect(screen.queryByRole('menuitem')).toBeNull();
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await act(release);
  expect(state(opener())).toMatchObject({ expanded: false, busy: false });
  expect(screen.queryByRole('menuitem')).toBeNull();
  await fireEvent.press(opener());
  expect(state(opener())).toMatchObject({ expanded: true, busy: false });
  expect(screen.getByRole('menuitem', { name: 'Sign out' })).toBeOnTheScreen();
});
