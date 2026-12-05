// @native:ki-toolbar
// @spec:306-react-native-navigation-workflows
import { expect, it, jest } from '@jest/globals';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiToolbar } from '@kimen/react-native/ki-toolbar';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { toolbarWidths, toolbars } from './navigation-workflows-support.js';
import { action, modal } from './overlay-support.js';
import { state } from './support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S4 keeps the cold overflow busy and dismisses it through Android Back', async () => {
  const release = holdLazyImports();
  await toolbars.renderOverlay(
    <KiToolbar label="Formatting">
      <KiButton>Cut</KiButton>
      <KiButton>Copy</KiButton>
      <KiButton>Paste</KiButton>
    </KiToolbar>,
  );
  await toolbarWidths(118, [44, 44, 44]);
  const opener = () => action('More actions');
  await fireEvent.press(opener());
  expect(state(opener())).toMatchObject({ expanded: false, busy: true });
  expect(action('Close')).toBeOnTheScreen();
  expect(screen.getByText('Paste')).toBeOnTheScreen();
  expect(screen.queryByRole('menuitem', { name: 'Paste' })).toBeNull();
  await fireEvent(modal(), 'requestClose');
  await act(release);
  expect(state(opener())).toMatchObject({ expanded: false, busy: false });
  expect(screen.queryByRole('menuitem')).toBeNull();
  await fireEvent.press(opener());
  expect(state(opener())).toMatchObject({ expanded: true, busy: false });
  expect(screen.getByRole('menuitem', { name: 'Paste' })).toBeOnTheScreen();
});
