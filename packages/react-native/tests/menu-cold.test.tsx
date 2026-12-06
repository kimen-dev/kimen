// @native:ki-menu
// @spec:081-ki-menu
import { expect, it, jest } from '@jest/globals';
import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { act, fireEvent, screen } from '@testing-library/react-native';
import { BackHandler, Platform, Pressable } from 'react-native';
import { compositeTests } from './composite-support.js';
import { holdLazyImports } from './hold-lazy-imports.js';
import type * as Cold from './hold-lazy-imports.js';
import { action } from './overlay-support.js';

jest.mock('react', () =>
  jest.requireActual<typeof Cold>('./hold-lazy-imports.js').mockReactWithHeldLazyImports(),
);

it('S8 cancels an unmounted menu on Android Back without opening it at chunk arrival', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const back = jest.spyOn(BackHandler, 'addEventListener');
  const release = holdLazyImports();
  await compositeTests('ki-menu').renderOverlay(
    <KiMenu anchor={<Pressable accessibilityRole="button" accessibilityLabel="Actions" />}>
      <KiMenuItem>Delete</KiMenuItem>
    </KiMenu>,
  );
  await fireEvent.press(action('Actions'));
  expect(screen.queryByRole('menuitem')).toBeNull();
  const cancel = back.mock.calls.at(-1)?.[1];
  await act(() => {
    expect(cancel?.({ type: 'hardwareBackPress', timeStamp: 0 })).toBe(true);
  });
  await act(release);
  expect(action('Actions')).toBeOnTheScreen();
  expect(screen.queryByRole('menuitem')).toBeNull();
  await fireEvent.press(action('Actions'));
  expect(screen.getByRole('menuitem', { name: 'Delete' })).toBeOnTheScreen();
});
