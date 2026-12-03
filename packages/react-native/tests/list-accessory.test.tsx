// @spec:107-interactive-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { Platform, Pressable, Text } from 'react-native';

import { KiButton } from '@kimen/react-native/ki-button';
import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { accessories, accessoryTheme, activationPaths } from './list-accessory-cases.js';
import { renderThemed } from './support.js';

it('S3 isolates a loading row accessory from its href and an ancestor Pressable', async () => {
  jest.replaceProperty(Platform, 'OS', 'android');
  const save = jest.fn();
  const route = jest.fn();
  const parent = jest.fn();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await renderThemed(
    <Pressable onPress={parent}>
      <KiList label="Settings">
        <KiListItem
          href="/settings"
          end={
            <KiButton loading onClick={save}>
              Save
            </KiButton>
          }
        >
          Settings
        </KiListItem>
      </KiList>
    </Pressable>,
    { ...accessoryTheme, onNavigate: route },
  );
  const target = screen.getByRole('button', { name: 'Save' });
  expect(target).not.toBeDisabled();
  expect(target.props.focusable).toBe(true);
  expect(target.props.accessibilityRespondsToUserInteraction).toBe(true);
  const user = userEvent.setup();
  await user.press(screen.getByText('Save', { includeHiddenElements: true }));
  expect(save).not.toHaveBeenCalled();
  expect(route).not.toHaveBeenCalled();
  expect(parent).not.toHaveBeenCalled();
  await user.press(screen.getByRole('link', { name: 'Settings' }));
  expect(route.mock.calls).toEqual([['/settings']]);
});

it.each(accessories)(
  'S3 S9 keeps the authored $role and generated destination independent',
  async ({ role, name, control, args }) => {
    const change = jest.fn();
    const route = jest.fn();
    const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
    await renderThemed(
      <KiList label="Settings">
        <KiListItem href="/settings" end={control(change)}>
          {name}
        </KiListItem>
      </KiList>,
      { ...accessoryTheme, onNavigate: route },
    );
    for (const [, press] of activationPaths) {
      change.mockClear();
      await press(screen.getByRole(role, { name }));
      expect(change.mock.calls).toEqual([args]);
      expect(route).not.toHaveBeenCalled();
    }
    change.mockClear();
    const destination = screen.getByRole('link', { name });
    for (const [, press] of activationPaths) {
      route.mockClear();
      await press(destination);
      expect(route.mock.calls).toEqual([['/settings']]);
      expect(change).not.toHaveBeenCalled();
    }
    expect(warning).toHaveBeenCalledTimes(1);
  },
);

it('S9 recognizes a custom value-change accessory without a Kimen marker', async () => {
  function Accessory({ onValueChange }: { onValueChange: () => void }) {
    return (
      <Pressable onPress={onValueChange} accessibilityRole="button">
        <Text>Change</Text>
      </Pressable>
    );
  }
  const change = jest.fn();
  const route = jest.fn();
  jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await renderThemed(
    <KiList label="Settings">
      <KiListItem href="/details" end={<Accessory onValueChange={change} />}>
        Details
      </KiListItem>
    </KiList>,
    { groups: [list], onNavigate: route },
  );
  await userEvent.setup().press(screen.getByRole('button', { name: 'Change' }));
  expect(change).toHaveBeenCalledTimes(1);
  expect(route).not.toHaveBeenCalled();
});
