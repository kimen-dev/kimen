// @native:ki-conversation-list
// @spec:209-ki-conversation-list
import { expect, it, jest } from '@jest/globals';
import { KiConversationList } from '@kimen/react-native/ki-conversation-list';
import { selectNativeTheme } from '@kimen/react-native/theme/onmars';
import { tokens as history } from '@kimen/react-native/theme/onmars/ki-conversation-list';
import { tokens as menu } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-menu-item';
import { act, fireEvent, screen, within } from '@testing-library/react-native';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { renderNavigation } from './navigation-support.js';
import { action, modal, modalContainer } from './overlay-support.js';
import { state } from './support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S6 dismisses both cold history surfaces before their content resolves', async () => {
  const releaseRows = holdLazyImports();
  const onKiDelete = jest.fn();
  await renderNavigation(
    <KiConversationList
      items={[
        {
          id: 'release',
          title: 'Release notes',
          updated: Date.now(),
          metadata: '4 December',
          running: true,
        },
      ]}
      runningLabel="In progress"
      onKiDelete={onKiDelete}
    />,
    [history, menu, item],
    { theme: (settings) => selectNativeTheme({ ...settings, reducedMotion: true }) },
  );
  expect(screen.getByText('Release notes')).toBeOnTheScreen();
  expect(screen.getByText('4 December')).toBeOnTheScreen();
  expect(screen.getByRole('progressbar', { name: 'In progress' })).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Release notes, 4 December' })).toBeNull();
  await act(releaseRows);
  const options = 'Options for Release notes, 4 December';
  await screen.findByRole('button', { name: options });
  const releaseMenu = holdLazyImports();
  const opener = () => action(options);
  await fireEvent.press(opener());
  expect(state(opener())).toMatchObject({ expanded: false, busy: true });
  expect(
    within(opener()).getByTestId('kimen-menu-anchor-loading', { includeHiddenElements: true }),
  ).toBeOnTheScreen();
  expect(action('Cancel')).toBeOnTheScreen();
  expect(screen.getByText('Rename')).toBeOnTheScreen();
  await fireEvent(modal(), 'requestClose');
  await act(releaseMenu);
  expect(state(opener())).toMatchObject({ expanded: false, busy: false });
  expect(
    within(opener()).queryByTestId('kimen-menu-anchor-loading', { includeHiddenElements: true }),
  ).toBeNull();
  expect(screen.queryByRole('menuitem')).toBeNull();

  await fireEvent.press(opener());
  expect(state(opener())).toMatchObject({ expanded: true, busy: false });
  const releaseDelete = holdLazyImports();
  await fireEvent.press(screen.getByRole('menuitem', { name: 'Delete' }));
  expect(screen.getByText('Delete this conversation?')).toBeOnTheScreen();
  expect(action('Cancel')).toBeOnTheScreen();
  expect(screen.queryByRole('button', { name: 'Delete' })).toBeNull();
  await fireEvent(modalContainer(), 'accessibilityEscape');
  await act(releaseDelete);
  expect(onKiDelete).not.toHaveBeenCalled();
  expect(screen.queryByText('Delete this conversation?')).toBeNull();
});
