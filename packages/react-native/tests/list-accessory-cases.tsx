import { fireEvent, userEvent } from '@testing-library/react-native';
import { KiButton } from '@kimen/react-native/ki-button';
import { KiCheckbox } from '@kimen/react-native/ki-checkbox';
import { KiSwitch } from '@kimen/react-native/ki-switch';
import { tokens as button } from '@kimen/react-native/theme/onmars/ki-button';
import { tokens as checkbox } from '@kimen/react-native/theme/onmars/ki-checkbox';
import { tokens as list } from '@kimen/react-native/theme/onmars/ki-list';
import { tokens as item } from '@kimen/react-native/theme/onmars/ki-list-item';
import { tokens as spinner } from '@kimen/react-native/theme/onmars/ki-spinner';
import { tokens as toggle } from '@kimen/react-native/theme/onmars/ki-switch';

export const accessoryTheme = { groups: [list, item, toggle, checkbox, button, spinner] };

export const accessories = [
  {
    role: 'switch',
    name: 'Notifications',
    control: (activate: () => void) => <KiSwitch onChange={activate} />,
    args: [{ checked: true }],
  },
  {
    role: 'checkbox',
    name: 'Email summary',
    control: (activate: () => void) => <KiCheckbox onChange={activate} />,
    args: [{ checked: true }],
  },
  {
    role: 'button',
    name: 'Manage settings',
    control: (activate: () => void) => <KiButton onClick={activate}>Manage settings</KiButton>,
    args: [],
  },
] as const;

export const activationPaths = [
  ['touch', (target: Parameters<typeof fireEvent>[0]) => userEvent.setup().press(target)],
  [
    'iOS accessibility tap',
    (target: Parameters<typeof fireEvent>[0]) => fireEvent(target, 'accessibilityTap'),
  ],
  [
    'Android accessibility click',
    (target: Parameters<typeof fireEvent>[0]) =>
      fireEvent(target, 'click', { currentTarget: 1, target: 1, nativeEvent: {} }),
  ],
] as const;
