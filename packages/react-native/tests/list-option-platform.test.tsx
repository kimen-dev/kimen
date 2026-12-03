// @spec:107-interactive-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { renderThemed } from './support.js';

it.each([
  ['ios', 'single', 'radio'],
  ['ios', 'multiple', 'checkbox'],
  ['android', 'single', 'radio'],
  ['android', 'multiple', 'checkbox'],
] as const)(
  'S5 S8 exposes mapped choice state and eligibility on %s for %s',
  async (os, mode, role) => {
    jest.replaceProperty(Platform, 'OS', os);
    const change = jest.fn();
    await renderThemed(
      <KiList label="Regions" selection={mode} onKiChange={change}>
        <KiListItem selected>North</KiListItem>
        <KiListItem disabled>Central</KiListItem>
        <KiListItem>South</KiListItem>
      </KiList>,
      { groups: [tokens] },
    );
    const north = screen.getByLabelText('North');
    const central = screen.getByLabelText('Central');
    const south = screen.getByLabelText('South');
    expect(north.props).toMatchObject({
      accessible: true,
      focusable: true,
      role,
      accessibilityState: { checked: true, disabled: false },
    });
    expect(central.props).toMatchObject({
      accessible: os === 'ios',
      focusable: false,
      accessibilityState: { disabled: true, checked: false },
    });
    expect(central.props.role).toBe(os === 'android' ? role : undefined);
    expect(central.props.onPress).toBeUndefined();
    expect(central.props.onAccessibilityTap).toBeUndefined();
    expect(central.props.accessibilityLabel).toBe('Central');
    expect(south.props).toMatchObject({
      accessible: true,
      focusable: true,
      role,
      accessibilityState: { checked: false },
    });
    await fireEvent(south, 'focus');
    expect(change).not.toHaveBeenCalled();
  },
);
