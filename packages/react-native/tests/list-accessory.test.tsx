// @spec:107-interactive-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { screen, userEvent } from '@testing-library/react-native';
import { Pressable, Text } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { KiSwitch } from '@kimen/react-native/ki-switch';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as toggle } from '@kimen/react-native/theme/onmars/ki-switch';
import { renderThemed } from './support.js';

it('S3 S9 gives the authored Kimen switch and generated destination separate targets', async () => {
  const change = jest.fn();
  const route = jest.fn();
  const warning = jest.spyOn(console, 'warn').mockImplementation(() => undefined);
  await renderThemed(
    <KiList label="Settings">
      <KiListItem href="/notifications" end={<KiSwitch onChange={change} />}>
        Notifications
      </KiListItem>
    </KiList>,
    { groups: [list, toggle], onNavigate: route },
  );
  const user = userEvent.setup();
  await user.press(screen.getByRole('switch', { name: 'Notifications' }));
  expect(change.mock.calls).toEqual([[{ checked: true }]]);
  expect(route).not.toHaveBeenCalled();
  await user.press(screen.getByRole('link', { name: 'Notifications' }));
  expect(route.mock.calls).toEqual([['/notifications']]);
  expect(change).toHaveBeenCalledTimes(1);
  expect(warning).toHaveBeenCalledTimes(1);
});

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
