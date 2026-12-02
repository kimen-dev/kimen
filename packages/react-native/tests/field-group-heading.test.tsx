import { expect, it, jest } from '@jest/globals';
import { screen } from '@testing-library/react-native';
import { Platform } from 'react-native';
import { KiCheckboxGroup } from '@kimen/react-native/ki-checkbox-group';
import { KiRadioGroup } from '@kimen/react-native/ki-radio-group';
import { tokens as checkboxGroup } from '@kimen/react-native/theme/onmars/ki-checkbox-group';
import { tokens as radioGroup } from '@kimen/react-native/theme/onmars/ki-radio-group';
import { fields, renderFields } from './fields-support.js';
import { first, hosts, state } from './support.js';

it.each([
  ['checkbox group', KiCheckboxGroup, checkboxGroup],
  ['radio group', KiRadioGroup, radioGroup],
] as const)(
  'keeps the Android %s heading out of hardware focus and announces disabled state',
  async (_, Group, tokens) => {
    jest.replaceProperty(Platform, 'OS', 'android');
    const heading = () =>
      first(hosts('View').filter((node) => node.props.accessibilityLabel === 'Regions'));
    const view = await renderFields(<Group label="Regions" />, [tokens]);
    expect({
      accessible: heading().props.accessible,
      focusable: heading().props.focusable,
      important: heading().props.importantForAccessibility,
      disabled: state(heading()).disabled,
    }).toEqual({ accessible: false, focusable: false, important: 'yes', disabled: false });
    await view.rerender(fields(<Group label="Regions" disabled />, [tokens]));
    expect(state(heading()).disabled).toBe(true);
    expect(screen.getByText('Regions')).toBeOnTheScreen();
  },
);
