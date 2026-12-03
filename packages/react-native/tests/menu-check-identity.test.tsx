// @native:ki-menu
// @spec:081-ki-menu
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Pressable } from 'react-native';

import { KiMenu } from '@kimen/react-native/ki-menu';
import { KiMenuGroup } from '@kimen/react-native/ki-menu-group';
import { KiMenuItem } from '@kimen/react-native/ki-menu-item';
import { tokens as menuBase } from '@kimen/react-native/theme/onmars/ki-menu';
import { tokens as menuMd } from '@kimen/react-native/theme/material3/ki-menu';
import { state } from './support.js';
import { compositeTests } from './composite-support.js';
import { action } from './overlay-support.js';

const { overlayTheme, renderOverlay } = compositeTests([menuBase, menuMd]);

it('S3 invalidates a local check when the host changes the authored value twice on the same row', async () => {
  const menu = (checked: boolean | undefined) => (
    <KiMenu open>
      <KiMenuItem type="checkbox" value="pin" {...(checked === undefined ? {} : { checked })}>
        Pin
      </KiMenuItem>
    </KiMenu>
  );
  const view = await renderOverlay(menu(false));
  const checked = () => state(screen.getByRole('checkbox', { name: 'Pin' })).checked;
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Pin' }));
  expect(checked()).toBe(true);
  await view.rerender(overlayTheme(menu(true)));
  expect(checked()).toBe(true);
  await view.rerender(overlayTheme(menu(false)));
  expect(checked()).toBe(false);
  await fireEvent.press(screen.getByRole('checkbox', { name: 'Pin' }));
  await view.rerender(overlayTheme(menu(undefined)));
  expect(checked()).toBe(false);
  await view.rerender(overlayTheme(menu(false)));
  expect(checked()).toBe(false);
});

it.each([{}, { value: 'same' }])(
  'S3 restores the selected radio by its row when values are absent or equal: %j',
  async (payload) => {
    const select = jest.fn();
    const actions = (reverse: boolean) => {
      const first = (
        <KiMenuItem key="name" type="radio" checked {...payload}>
          Name
        </KiMenuItem>
      );
      const second = (
        <KiMenuItem key="date" type="radio" {...payload}>
          Date
        </KiMenuItem>
      );
      return reverse ? [second, first] : [first, second];
    };
    const sheet = (reverse: boolean) => (
      <KiMenu
        anchor={<Pressable accessibilityRole="button" accessibilityLabel="Sort" />}
        onKiSelect={select}
      >
        <KiMenuGroup label="Files">{actions(reverse)}</KiMenuGroup>
        <KiMenuGroup label="Folders">
          <KiMenuItem type="radio" checked {...payload}>
            Folder name
          </KiMenuItem>
        </KiMenuGroup>
      </KiMenu>
    );
    const view = await renderOverlay(sheet(false));
    await fireEvent.press(action('Sort'));
    await fireEvent.press(screen.getByRole('radio', { name: 'Date' }));
    expect(select).toHaveBeenCalledWith({ value: payload.value ?? '', checked: true });
    await view.rerender(overlayTheme(sheet(true)));
    await fireEvent.press(action('Sort'));
    expect(state(screen.getByRole('radio', { name: 'Date' })).checked).toBe(true);
    expect(state(screen.getByRole('radio', { name: 'Name' })).checked).toBe(false);
    expect(state(screen.getByRole('radio', { name: 'Folder name' })).checked).toBe(true);
  },
);
