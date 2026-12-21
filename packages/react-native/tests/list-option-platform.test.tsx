// @spec:107-interactive-list
// @native:ki-list
// @native:ki-list-item
import { expect, it, jest } from '@jest/globals';
import { fireEvent, screen } from '@testing-library/react-native';
import { Platform } from 'react-native';

import { KiList } from '@kimen/react-native/ki-list';
import { KiListItem } from '@kimen/react-native/ki-list-item';
import { tokens } from '@kimen/react-native/theme/onmars/ki-list';
import { first, renderThemed, styles } from './support.js';
import { themeGroups, themeProfiles, themeSelector } from './theme-support.js';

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

it.each(themeProfiles)(
  'S4 S13 paints disabled choices distinctly in $name $scheme contrast=$increasedContrast',
  async ({ name, scheme, increasedContrast }) => {
    jest.replaceProperty(Platform, 'OS', 'ios');
    const select = themeSelector(name);
    for (const selection of ['single', 'multiple'] as const) {
      const view = await renderThemed(
        <KiList selection={selection}>
          <KiListItem secondary="Available">Luis</KiListItem>
          <KiListItem disabled secondary="Unavailable">
            Sara
          </KiListItem>
        </KiList>,
        {
          theme: (options) => select({ ...options, increasedContrast }),
          groups: themeGroups(name, 'ki-list'),
          scheme,
        },
      );
      const enabled = screen.getByLabelText('Luis');
      const disabled = screen.getByLabelText('Sara');
      expect(styles(disabled).backgroundColor).not.toBe(styles(enabled).backgroundColor);
      expect(styles(screen.getByText('Sara', { includeHiddenElements: true })).color).not.toBe(
        styles(screen.getByText('Luis', { includeHiddenElements: true })).color,
      );
      expect(
        styles(screen.getByText('Unavailable', { includeHiddenElements: true })).color,
      ).not.toBe(styles(screen.getByText('Available', { includeHiddenElements: true })).color);
      const mark = (row: typeof enabled) =>
        first(
          row.queryAll(
            (node) => Number(styles(node).borderWidth) > 0 && Number(styles(node).width) > 0,
          ),
        );
      expect(mark(disabled)).toBeDefined();
      expect(mark(enabled)).toBeDefined();
      expect(styles(mark(disabled)).borderColor).not.toBe(styles(mark(enabled)).borderColor);
      await view.unmount();
    }
  },
);
